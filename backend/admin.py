from __future__ import annotations



import math
import os
import platform
import time



from datetime import datetime, timedelta, timezone



from typing import Literal



from bson import ObjectId



from fastapi import (



    APIRouter,



    Depends,



    HTTPException,



    Query,



    status,



)



from pydantic import BaseModel



from pymongo.errors import PyMongoError



from auth import (



    get_current_user,



    users_collection,



)



# ============================================================



# ROUTER



# ============================================================



router = APIRouter(



    prefix="/admin",



    tags=["Admin"],



)



# ============================================================



# DATABASE



# ============================================================



database = users_collection.database



# These collections are optional.



# If they do not exist yet, MongoDB simply reports 0 documents.



comparisons_collection = database["comparisons"]



image_history_collection = database["image_generations"]



history_collection = database["history"]



comparison_history_collection = database["comparison_history"]
admin_health_history_collection = database["admin_health_history"]
admin_reports_collection = database["admin_reports"]



# ============================================================



# REQUEST MODELS



# ============================================================



class UpdateUserRoleRequest(BaseModel):



    role: Literal["user", "admin"]



class UpdateUserStatusRequest(BaseModel):



    is_active: bool



# ============================================================



# HELPERS



# ============================================================



def utc_now() -> datetime:



    return datetime.now(timezone.utc)



def object_id_from_string(value: str) -> ObjectId:



    """



    Safely convert a string MongoDB ID into ObjectId.



    """



    try:



        return ObjectId(value)



    except Exception:



        raise HTTPException(



            status_code=status.HTTP_400_BAD_REQUEST,



            detail="Invalid user ID.",



        )



def serialize_datetime(value):



    """



    Convert MongoDB datetime values into JSON-safe ISO strings.



    """



    if value is None:



        return None



    if isinstance(value, datetime):



        if value.tzinfo is None:



            value = value.replace(



                tzinfo=timezone.utc,



            )



        return value.isoformat()



    return str(value)



def serialize_admin_user(user: dict) -> dict:



    """



    Return safe user information.



    Never expose:



    - password hashes



    - reset tokens



    - verification tokens



    - OAuth secrets



    """



    return {



        "id": str(user["_id"]),



        "name": user.get(



            "name",



            "",



        ),



        "email": user.get(



            "email",



            "",



        ),



        "role": user.get(



            "role",



            "user",



        ),



        "is_active": user.get(



            "is_active",



            True,



        ),



        "email_verified": user.get(



            "email_verified",



            False,



        ),



        "auth_provider": user.get(



            "auth_provider",



            "local",



        ),



        "avatar_url": user.get(



            "avatar_url",



        ),



        "created_at": serialize_datetime(



            user.get("created_at"),



        ),



        "updated_at": serialize_datetime(



            user.get("updated_at"),



        ),



        "email_verified_at": serialize_datetime(



            user.get("email_verified_at"),



        ),



        "last_login_at": serialize_datetime(



            user.get("last_login_at"),



        ),



    }



# ============================================================



# ADMIN AUTHORIZATION



# ============================================================



async def require_admin(



    current_user=Depends(



        get_current_user



    ),



):



    """



    Allow only authenticated users whose MongoDB role is 'admin'.



    We deliberately check the current MongoDB user document rather



    than trusting only the role stored in the JWT.



    """



    if current_user.get(



        "role",



        "user",



    ) != "admin":



        raise HTTPException(



            status_code=status.HTTP_403_FORBIDDEN,



            detail="Administrator access required.",



        )



    if not current_user.get(



        "is_active",



        True,



    ):



        raise HTTPException(



            status_code=status.HTTP_403_FORBIDDEN,



            detail="Administrator account is disabled.",



        )



    return current_user



# ============================================================



# HEALTH



# ============================================================



@router.get(



    "/health",



    summary="Admin API Health",



)



async def admin_health(



    admin=Depends(require_admin),



):



    return {



        "status": "ok",



        "message": "Admin API is running.",



    }



# ============================================================



# OVERVIEW



# ============================================================



@router.get(



    "/overview",



    summary="Admin Dashboard Overview",



)



async def admin_overview(



    admin=Depends(require_admin),



):



    """



    Return real MongoDB statistics for the Admin Dashboard.



    """



    try:



        # ----------------------------------------------------



        # USER STATISTICS



        # ----------------------------------------------------



        total_users = (



            users_collection.count_documents({})



        )



        active_users = (



            users_collection.count_documents(



                {



                    "is_active": {



                        "$ne": False



                    }



                }



            )



        )



        disabled_users = (



            users_collection.count_documents(



                {



                    "is_active": False



                }



            )



        )



        admin_users = (



            users_collection.count_documents(



                {



                    "role": "admin"



                }



            )



        )



        regular_users = (



            users_collection.count_documents(



                {



                    "$or": [



                        {



                            "role": "user"



                        },



                        {



                            "role": {



                                "$exists": False



                            }



                        },



                    ]



                }



            )



        )



        verified_users = (



            users_collection.count_documents(



                {



                    "email_verified": True



                }



            )



        )



        unverified_users = (



            users_collection.count_documents(



                {



                    "email_verified": {



                        "$ne": True



                    }



                }



            )



        )



        # ----------------------------------------------------



        # AUTH PROVIDERS



        # ----------------------------------------------------



        local_users = (



            users_collection.count_documents(



                {



                    "$or": [



                        {



                            "auth_provider": "local"



                        },



                        {



                            "auth_provider": {



                                "$exists": False



                            }



                        },



                    ]



                }



            )



        )



        google_users = (



            users_collection.count_documents(



                {



                    "auth_provider": "google"



                }



            )



        )



        github_users = (



            users_collection.count_documents(



                {



                    "auth_provider": "github"



                }



            )



        )



        # ----------------------------------------------------



        # RECENT USERS



        # ----------------------------------------------------



        seven_days_ago = (



            utc_now()



            - timedelta(days=7)



        )



        new_users_last_7_days = (



            users_collection.count_documents(



                {



                    "created_at": {



                        "$gte": seven_days_ago



                    }



                }



            )



        )



        thirty_days_ago = (



            utc_now()



            - timedelta(days=30)



        )



        new_users_last_30_days = (



            users_collection.count_documents(



                {



                    "created_at": {



                        "$gte": thirty_days_ago



                    }



                }



            )



        )



        # ----------------------------------------------------



        # OPTIONAL PROJECT COLLECTIONS



        # ----------------------------------------------------



        total_comparisons = (



            comparisons_collection.count_documents({})



        )



        total_generated_images = (



            image_history_collection.count_documents({})



        )



        # ----------------------------------------------------



        # RECENT REGISTRATIONS



        # ----------------------------------------------------



        recent_cursor = (



            users_collection



            .find({})



            .sort(



                "created_at",



                -1,



            )



            .limit(5)



        )



        recent_users = [



            serialize_admin_user(user)



            for user in recent_cursor



        ]



        # ----------------------------------------------------



        # RESPONSE



        # ----------------------------------------------------



        return {



            "status": "success",



            "users": {



                "total": total_users,



                "active": active_users,



                "disabled": disabled_users,



                "admins": admin_users,



                "regular_users": regular_users,



                "verified": verified_users,



                "unverified": unverified_users,



                "new_last_7_days": new_users_last_7_days,



                "new_last_30_days": new_users_last_30_days,



            },



            "authentication": {



                "local": local_users,



                "google": google_users,



                "github": github_users,



            },



            "activity": {



                "total_comparisons": total_comparisons,



                "total_generated_images": total_generated_images,



            },



            "recent_users": recent_users,



            "generated_at": (



                utc_now().isoformat()



            ),



        }



    except PyMongoError as error:



        print(



            "Admin overview database error:",



            error,



        )



        raise HTTPException(



            status_code=500,



            detail=(



                "Unable to load admin dashboard statistics."



            ),



        )



# ============================================================



# LIST USERS



# ============================================================



@router.get(



    "/users",



    summary="List Users",



)



async def list_users(



    search: str | None = Query(



        default=None,



        max_length=100,



    ),



    role: Literal[



        "user",



        "admin",



    ] | None = Query(



        default=None,



    ),



    is_active: bool | None = Query(



        default=None,



    ),



    email_verified: bool | None = Query(



        default=None,



    ),



    page: int = Query(



        default=1,



        ge=1,



    ),



    limit: int = Query(



        default=20,



        ge=1,



        le=100,



    ),



    admin=Depends(require_admin),



):



    """



    List users with:



    - search



    - role filter



    - account status filter



    - verification filter



    - pagination



    """



    try:



        query = {}



        # ----------------------------------------------------



        # SEARCH



        # ----------------------------------------------------



        if search:



            clean_search = (



                search.strip()



            )



            if clean_search:



                query["$or"] = [



                    {



                        "name": {



                            "$regex": clean_search,



                            "$options": "i",



                        }



                    },



                    {



                        "email": {



                            "$regex": clean_search,



                            "$options": "i",



                        }



                    },



                ]



        # ----------------------------------------------------



        # ROLE



        # ----------------------------------------------------



        if role is not None:



            query["role"] = role



        # ----------------------------------------------------



        # ACTIVE STATUS



        # ----------------------------------------------------



        if is_active is not None:



            query["is_active"] = is_active



        # ----------------------------------------------------



        # EMAIL VERIFICATION



        # ----------------------------------------------------



        if email_verified is not None:



            query["email_verified"] = (



                email_verified



            )



        # ----------------------------------------------------



        # PAGINATION



        # ----------------------------------------------------



        total = (



            users_collection



            .count_documents(query)



        )



        skip = (



            (page - 1)



            * limit



        )



        cursor = (



            users_collection



            .find(query)



            .sort(



                "created_at",



                -1,



            )



            .skip(skip)



            .limit(limit)



        )



        users = [



            serialize_admin_user(user)



            for user in cursor



        ]



        total_pages = (



            (total + limit - 1)



            // limit



        )



        return {



            "status": "success",



            "users": users,



            "pagination": {



                "page": page,



                "limit": limit,



                "total": total,



                "total_pages": total_pages,



                "has_previous": page > 1,



                "has_next": page < total_pages,



            },



        }



    except PyMongoError as error:



        print(



            "Admin users database error:",



            error,



        )



        raise HTTPException(



            status_code=500,



            detail="Unable to load users.",



        )



# ============================================================



# GET ONE USER



# ============================================================



@router.get(



    "/users/{user_id}",



    summary="Get User Details",



)



async def get_user_details(



    user_id: str,



    admin=Depends(require_admin),



):



    object_id = object_id_from_string(



        user_id



    )



    try:



        user = (



            users_collection.find_one(



                {



                    "_id": object_id



                }



            )



        )



        if not user:



            raise HTTPException(



                status_code=404,



                detail="User not found.",



            )



        return {



            "status": "success",



            "user": (



                serialize_admin_user(



                    user



                )



            ),



        }



    except HTTPException:



        raise



    except PyMongoError as error:



        print(



            "Admin get user error:",



            error,



        )



        raise HTTPException(



            status_code=500,



            detail="Unable to load user.",



        )



# ============================================================



# UPDATE ROLE



# ============================================================



@router.patch(



    "/users/{user_id}/role",



    summary="Update User Role",



)



async def update_user_role(



    user_id: str,



    request: UpdateUserRoleRequest,



    admin=Depends(require_admin),



):



    object_id = object_id_from_string(



        user_id



    )



    # --------------------------------------------------------



    # PREVENT ADMIN FROM REMOVING OWN ADMIN ROLE



    # --------------------------------------------------------



    if (



        object_id == admin["_id"]



        and request.role != "admin"



    ):



        raise HTTPException(



            status_code=400,



            detail=(



                "You cannot remove your own administrator role."



            ),



        )



    try:



        user = (



            users_collection.find_one(



                {



                    "_id": object_id



                }



            )



        )



        if not user:



            raise HTTPException(



                status_code=404,



                detail="User not found.",



            )



        users_collection.update_one(



            {



                "_id": object_id



            },



            {



                "$set": {



                    "role": request.role,



                    "updated_at": utc_now(),



                }



            },



        )



        updated_user = (



            users_collection.find_one(



                {



                    "_id": object_id



                }



            )



        )



        return {



            "status": "success",



            "message": (



                f"User role changed to "



                f"{request.role}."



            ),



            "user": (



                serialize_admin_user(



                    updated_user



                )



            ),



        }



    except HTTPException:



        raise



    except PyMongoError as error:



        print(



            "Admin role update error:",



            error,



        )



        raise HTTPException(



            status_code=500,



            detail=(



                "Unable to update user role."



            ),



        )



# ============================================================



# ENABLE / DISABLE USER



# ============================================================



@router.patch(



    "/users/{user_id}/status",



    summary="Enable or Disable User",



)



async def update_user_status(



    user_id: str,



    request: UpdateUserStatusRequest,



    admin=Depends(require_admin),



):



    object_id = object_id_from_string(



        user_id



    )



    # --------------------------------------------------------



    # PREVENT SELF-DISABLE



    # --------------------------------------------------------



    if (



        object_id == admin["_id"]



        and request.is_active is False



    ):



        raise HTTPException(



            status_code=400,



            detail=(



                "You cannot disable your own administrator account."



            ),



        )



    try:



        user = (



            users_collection.find_one(



                {



                    "_id": object_id



                }



            )



        )



        if not user:



            raise HTTPException(



                status_code=404,



                detail="User not found.",



            )



        users_collection.update_one(



            {



                "_id": object_id



            },



            {



                "$set": {



                    "is_active":



                        request.is_active,



                    "updated_at":



                        utc_now(),



                }



            },



        )



        updated_user = (



            users_collection.find_one(



                {



                    "_id": object_id



                }



            )



        )



        account_status = (



            "enabled"



            if request.is_active



            else "disabled"



        )



        return {



            "status": "success",



            "message": (



                f"User account {account_status}."



            ),



            "user": (



                serialize_admin_user(



                    updated_user



                )



            ),



        }



    except HTTPException:



        raise



    except PyMongoError as error:



        print(



            "Admin status update error:",



            error,



        )



        raise HTTPException(



            status_code=500,



            detail=(



                "Unable to update user status."



            ),



        )



# ============================================================



# DELETE USER



# ============================================================



@router.delete(



    "/users/{user_id}",



    summary="Delete User",



)



async def delete_user(



    user_id: str,



    admin=Depends(require_admin),



):



    object_id = object_id_from_string(



        user_id



    )



    # --------------------------------------------------------



    # PREVENT SELF DELETE



    # --------------------------------------------------------



    if object_id == admin["_id"]:



        raise HTTPException(



            status_code=400,



            detail=(



                "You cannot delete your own administrator account."



            ),



        )



    try:



        user = (



            users_collection.find_one(



                {



                    "_id": object_id



                }



            )



        )



        if not user:



            raise HTTPException(



                status_code=404,



                detail="User not found.",



            )



        result = (



            users_collection.delete_one(



                {



                    "_id": object_id



                }



            )



        )



        if result.deleted_count != 1:



            raise HTTPException(



                status_code=500,



                detail=(



                    "User could not be deleted."



                ),



            )



        return {



            "status": "success",



            "message": (



                "User deleted successfully."



            ),



            "deleted_user": {



                "id": user_id,



                "name": user.get(



                    "name",



                    "",



                ),



                "email": user.get(



                    "email",



                    "",



                ),



            },



        }



    except HTTPException:



        raise



    except PyMongoError as error:



        print(



            "Admin delete user error:",



            error,



        )



        raise HTTPException(



            status_code=500,



            detail="Unable to delete user.",



        )



# ============================================================



# CONVERSATIONS



# ============================================================



def serialize_admin_conversation(document: dict) -> dict:



    responses = document.get("responses") or []



    successful = [r for r in responses if r.get("status") == "success"]



    failed = [r for r in responses if r.get("status") != "success"]



    times = []



    for response in successful:



        try:



            if response.get("response_time") is not None:



                times.append(float(response["response_time"]))



        except (TypeError, ValueError):



            pass



    best = document.get("best_response") or {}



    return {



        "id": str(document["_id"]),



        "user_id": str(document.get("user_id") or ""),



        "prompt": document.get("prompt") or "",



        "interaction_type": document.get("interaction_type") or "comparison",



        "mode": document.get("mode") or "",



        "models_requested": document.get("models_requested", len(responses)),



        "models_compared": document.get("models_compared", len(successful)),



        "successful_responses": len(successful),



        "failed_responses": len(failed),



        "average_response_time": round(sum(times) / len(times), 3) if times else 0,



        "winner": {



            "model": best.get("model"),



            "model_id": best.get("model_id"),



            "overall_score": best.get("overall_score"),



            "response_time": best.get("response_time"),



        },



        "evaluation_method": document.get("evaluation_method"),



        "created_at": serialize_datetime(document.get("created_at")),



    }



def admin_conversation_user(user_id):



    if not user_id:



        return None



    try:



        user = users_collection.find_one(



            {"_id": ObjectId(str(user_id))},



            {"name": 1, "email": 1, "role": 1, "avatar_url": 1},



        )



    except Exception:



        return None



    if not user:



        return None



    return {



        "id": str(user["_id"]),



        "name": user.get("name"),



        "email": user.get("email"),



        "role": user.get("role", "user"),



        "avatar_url": user.get("avatar_url"),



    }



@router.get("/conversations/stats", summary="Conversation Statistics")



async def get_conversation_stats(admin=Depends(require_admin)):



    try:



        total = history_collection.count_documents({})



        comparisons = history_collection.count_documents({



            "$or": [



                {"interaction_type": "comparison"},



                {"interaction_type": {"$exists": False}},



            ]



        })



        chats = history_collection.count_documents({"interaction_type": "chat"})



        pipeline = [



            {"$unwind": "$responses"},



            {"$group": {



                "_id": None,



                "total_responses": {"$sum": 1},



                "successful_responses": {"$sum": {"$cond": [



                    {"$eq": ["$responses.status", "success"]}, 1, 0



                ]}},



                "failed_responses": {"$sum": {"$cond": [



                    {"$eq": ["$responses.status", "success"]}, 0, 1



                ]}},



                "average_response_time": {"$avg": {"$cond": [



                    {"$eq": ["$responses.status", "success"]},



                    "$responses.response_time", None



                ]}},



            }},



        ]



        rows = list(history_collection.aggregate(pipeline))



        stats = rows[0] if rows else {}



        return {



            "status": "success",



            "total": total,



            "comparisons": comparisons,



            "chats": chats,



            "successful_responses": stats.get("successful_responses", 0),



            "failed_responses": stats.get("failed_responses", 0),



            "total_responses": stats.get("total_responses", 0),



            "average_response_time": round(stats.get("average_response_time", 0) or 0, 3),



        }



    except PyMongoError as error:



        print("Admin conversation stats error:", error)



        raise HTTPException(status_code=500, detail="Unable to load conversation statistics.")



@router.get("/conversations", summary="List Conversations")



async def get_admin_conversations(



    page: int = Query(default=1, ge=1),



    limit: int = Query(default=20, ge=1, le=100),



    search: str | None = Query(default=None, max_length=200),



    interaction_type: str | None = Query(default=None),



    mode: str | None = Query(default=None),



    model: str | None = Query(default=None),



    admin=Depends(require_admin),



):



    try:



        query = {}



        if search and search.strip():



            s = search.strip()



            query["$or"] = [



                {"prompt": {"$regex": s, "$options": "i"}},



                {"responses.model": {"$regex": s, "$options": "i"}},



                {"responses.model_id": {"$regex": s, "$options": "i"}},



            ]



        if interaction_type and interaction_type != "all":



            query["interaction_type"] = interaction_type



        if mode and mode != "all":



            query["mode"] = mode



        if model and model != "all":



            query["responses.model_id"] = model



        total = history_collection.count_documents(query)



        total_pages = math.ceil(total / limit) if total else 0



        cursor = (



            history_collection.find(query)



            .sort("created_at", -1)



            .skip((page - 1) * limit)



            .limit(limit)



        )



        conversations = []



        for document in cursor:



            item = serialize_admin_conversation(document)



            item["user"] = admin_conversation_user(document.get("user_id"))



            conversations.append(item)



        return {



            "status": "success",



            "conversations": conversations,



            "pagination": {



                "page": page,



                "limit": limit,



                "total": total,



                "total_pages": total_pages,



                "has_previous": page > 1,



                "has_next": page < total_pages,



            },



        }



    except PyMongoError as error:



        print("Admin conversations error:", error)



        raise HTTPException(status_code=500, detail="Unable to load conversations.")



@router.get("/conversations/{conversation_id}", summary="Get Conversation Details")



async def get_admin_conversation(conversation_id: str, admin=Depends(require_admin)):



    try:



        object_id = ObjectId(conversation_id)



    except Exception:



        raise HTTPException(status_code=400, detail="Invalid conversation ID.")



    try:



        document = history_collection.find_one({"_id": object_id})



        if not document:



            raise HTTPException(status_code=404, detail="Conversation not found.")



        responses = []



        for r in document.get("responses", []):



            responses.append({



                "model": r.get("model"),



                "model_id": r.get("model_id"),



                "status": r.get("status"),



                "response": r.get("response"),



                "response_time": r.get("response_time"),



                "word_count": r.get("word_count"),



                "scores": r.get("scores"),



                "overall_score": r.get("overall_score"),



                "rank": r.get("rank"),



                "error": r.get("error"),



            })



        return {



            "status": "success",



            "conversation": {



                "id": str(document["_id"]),



                "user_id": str(document.get("user_id") or ""),



                "user": admin_conversation_user(document.get("user_id")),



                "prompt": document.get("prompt", ""),



                "interaction_type": document.get("interaction_type", "comparison"),



                "mode": document.get("mode", ""),



                "models_requested": document.get("models_requested", len(responses)),



                "models_compared": document.get("models_compared", 0),



                "responses": responses,



                "best_response": document.get("best_response"),



                "evaluation_method": document.get("evaluation_method"),



                "created_at": serialize_datetime(document.get("created_at")),



            },



        }



    except HTTPException:



        raise



    except PyMongoError as error:



        print("Admin get conversation error:", error)



        raise HTTPException(status_code=500, detail="Unable to load conversation.")



@router.delete("/conversations/{conversation_id}", summary="Delete Conversation")



async def delete_admin_conversation(conversation_id: str, admin=Depends(require_admin)):



    try:



        object_id = ObjectId(conversation_id)



    except Exception:



        raise HTTPException(status_code=400, detail="Invalid conversation ID.")



    try:



        result = history_collection.delete_one({"_id": object_id})



        if result.deleted_count == 0:



            raise HTTPException(status_code=404, detail="Conversation not found.")



        return {



            "status": "success",



            "message": "Conversation deleted successfully.",



            "conversation_id": conversation_id,



        }



    except HTTPException:



        raise



    except PyMongoError as error:



        print("Admin delete conversation error:", error)



        raise HTTPException(status_code=500, detail="Unable to delete conversation.")



# ============================================================



# ADMIN - IMAGE MANAGEMENT



# ============================================================



def serialize_admin_image(document: dict) -> dict:



    """Serialize an AI-generated image for the admin dashboard."""



    return {



        "id": str(document.get("_id", "")),



        "user_id": str(document.get("user_id") or ""),



        "prompt": document.get("prompt") or "",



        "image_url": document.get("image_url") or "",



        "model": (



            document.get("model")



            or document.get("model_name")



            or document.get("provider")



            or "Image model"



        ),



        "width": document.get("width"),



        "height": document.get("height"),



        "created_at": serialize_datetime(document.get("created_at")),



    }



def admin_image_user(user_id):



    if not user_id:



        return None



    try:



        user = users_collection.find_one(



            {"_id": ObjectId(str(user_id))},



            {"name": 1, "email": 1, "role": 1, "avatar_url": 1},



        )



    except Exception:



        return None



    if not user:



        return None



    return {



        "id": str(user["_id"]),



        "name": user.get("name"),



        "email": user.get("email"),



        "role": user.get("role", "user"),



        "avatar_url": user.get("avatar_url"),



    }



@router.get("/images", summary="List Generated Images")



async def get_admin_images(



    page: int = Query(default=1, ge=1),



    limit: int = Query(default=12, ge=1, le=100),



    search: str | None = Query(default=None, max_length=200),



    admin=Depends(require_admin),



):



    try:



        query = {}



        if search and search.strip():



            s = search.strip()



            query["$or"] = [



                {"prompt": {"$regex": s, "$options": "i"}},



                {"model": {"$regex": s, "$options": "i"}},



                {"model_name": {"$regex": s, "$options": "i"}},



                {"provider": {"$regex": s, "$options": "i"}},



            ]



        total = image_history_collection.count_documents(query)



        total_pages = math.ceil(total / limit) if total else 0



        cursor = (



            image_history_collection.find(query)



            .sort("created_at", -1)



            .skip((page - 1) * limit)



            .limit(limit)



        )



        images = []



        for document in cursor:



            item = serialize_admin_image(document)



            item["user"] = admin_image_user(document.get("user_id"))



            images.append(item)



        return {



            "status": "success",



            "images": images,



            "pagination": {



                "page": page,



                "limit": limit,



                "total": total,



                "total_pages": total_pages,



                "has_previous": page > 1,



                "has_next": page < total_pages if total_pages else False,



            },



        }



    except PyMongoError as error:



        print("Admin images error:", error)



        raise HTTPException(status_code=500, detail="Unable to load generated images.")



@router.get("/images/{image_id}", summary="Get Generated Image")



async def get_admin_image(image_id: str, admin=Depends(require_admin)):



    try:



        object_id = ObjectId(image_id)



    except Exception:



        raise HTTPException(status_code=400, detail="Invalid image ID.")



    try:



        document = image_history_collection.find_one({"_id": object_id})



        if not document:



            raise HTTPException(status_code=404, detail="Generated image not found.")



        image = serialize_admin_image(document)



        image["user"] = admin_image_user(document.get("user_id"))



        return {"status": "success", "image": image}



    except HTTPException:



        raise



    except PyMongoError as error:



        print("Admin get image error:", error)



        raise HTTPException(status_code=500, detail="Unable to load generated image.")



@router.delete("/images/{image_id}", summary="Delete Generated Image")



async def delete_admin_image(image_id: str, admin=Depends(require_admin)):



    try:



        object_id = ObjectId(image_id)



    except Exception:



        raise HTTPException(status_code=400, detail="Invalid image ID.")



    try:



        document = image_history_collection.find_one({"_id": object_id})



        if not document:



            raise HTTPException(status_code=404, detail="Generated image not found.")



        result = image_history_collection.delete_one({"_id": object_id})



        if result.deleted_count != 1:



            raise HTTPException(



                status_code=500,



                detail="Generated image could not be deleted.",



            )



        return {



            "status": "success",



            "message": "Generated image deleted successfully.",



            "image_id": image_id,



        }



    except HTTPException:



        raise



    except PyMongoError as error:



        print("Admin delete image error:", error)



        raise HTTPException(status_code=500, detail="Unable to delete generated image.")



# ============================================================



# ADMIN - WEB SEARCH MONITORING



# ============================================================



def serialize_admin_web_search(document: dict) -> dict:



    """Serialize web-search activity embedded in a history document."""



    web_search = document.get("web_search") or {}



    results = web_search.get("results") or document.get("sources") or []



    return {



        "id": str(document.get("_id", "")),



        "user_id": str(document.get("user_id") or ""),



        "prompt": document.get("prompt") or "",



        "interaction_type": document.get("interaction_type") or "comparison",



        "mode": document.get("mode") or "",



        "enabled": bool(web_search.get("enabled")),



        "status": web_search.get("status") or "unknown",



        "provider": web_search.get("provider"),



        "query": web_search.get("query") or "",



        "result_count": web_search.get("result_count", len(results)),



        "created_at": serialize_datetime(document.get("created_at")),



    }



@router.get("/web-search/stats", summary="Web Search Statistics")



async def get_admin_web_search_stats(admin=Depends(require_admin)):



    try:



        base_query = {"web_search.enabled": True}



        total = history_collection.count_documents(base_query)



        successful = history_collection.count_documents({



            **base_query,



            "web_search.status": {



                "$in": ["success", "successful", "completed", "ok"]



            },



        })



        failed = history_collection.count_documents({



            **base_query,



            "web_search.status": {



                "$in": ["failed", "error", "unavailable"]



            },



        })



        result_pipeline = [



            {"$match": base_query},



            {



                "$group": {



                    "_id": None,



                    "total_results": {



                        "$sum": {"$ifNull": ["$web_search.result_count", 0]}



                    },



                    "average_results": {



                        "$avg": {"$ifNull": ["$web_search.result_count", 0]}



                    },



                    "users": {"$addToSet": "$user_id"},



                    "providers": {"$addToSet": "$web_search.provider"},



                }



            },



        ]



        rows = list(history_collection.aggregate(result_pipeline))



        aggregate = rows[0] if rows else {}



        providers = [



            provider



            for provider in aggregate.get("providers", [])



            if provider



        ]



        return {



            "status": "success",



            "total_searches": total,



            "successful_searches": successful,



            "failed_searches": failed,



            "other_searches": max(total - successful - failed, 0),



            "total_results": aggregate.get("total_results", 0) or 0,



            "average_results": round(



                aggregate.get("average_results", 0) or 0,



                2,



            ),



            "unique_users": len([



                user_id



                for user_id in aggregate.get("users", [])



                if user_id



            ]),



            "providers": providers,



        }



    except PyMongoError as error:



        print("Admin web search stats error:", error)



        raise HTTPException(



            status_code=500,



            detail="Unable to load web search statistics.",



        )



@router.get("/web-search", summary="List Web Searches")



async def get_admin_web_searches(



    page: int = Query(default=1, ge=1),



    limit: int = Query(default=20, ge=1, le=100),



    search: str | None = Query(default=None, max_length=200),



    provider: str | None = Query(default=None, max_length=100),



    search_status: str | None = Query(default=None, max_length=50),



    admin=Depends(require_admin),



):



    try:



        conditions = [{"web_search.enabled": True}]



        if search and search.strip():



            value = search.strip()



            conditions.append({



                "$or": [



                    {"prompt": {"$regex": value, "$options": "i"}},



                    {"web_search.query": {"$regex": value, "$options": "i"}},



                    {"web_search.provider": {"$regex": value, "$options": "i"}},



                ]



            })



        if provider and provider != "all":



            conditions.append({"web_search.provider": provider})



        if search_status and search_status != "all":



            conditions.append({"web_search.status": search_status})



        query = conditions[0] if len(conditions) == 1 else {"$and": conditions}



        total = history_collection.count_documents(query)



        total_pages = math.ceil(total / limit) if total else 0



        cursor = (



            history_collection.find(query)



            .sort("created_at", -1)



            .skip((page - 1) * limit)



            .limit(limit)



        )



        searches = []



        for document in cursor:



            item = serialize_admin_web_search(document)



            item["user"] = admin_conversation_user(document.get("user_id"))



            searches.append(item)



        return {



            "status": "success",



            "searches": searches,



            "pagination": {



                "page": page,



                "limit": limit,



                "total": total,



                "total_pages": total_pages,



                "has_previous": page > 1,



                "has_next": page < total_pages if total_pages else False,



            },



        }



    except PyMongoError as error:



        print("Admin web searches error:", error)



        raise HTTPException(



            status_code=500,



            detail="Unable to load web search activity.",



        )



@router.get("/web-search/{history_id}", summary="Get Web Search Details")



async def get_admin_web_search(



    history_id: str,



    admin=Depends(require_admin),



):



    try:



        object_id = ObjectId(history_id)



    except Exception:



        raise HTTPException(



            status_code=400,



            detail="Invalid web search history ID.",



        )



    try:



        document = history_collection.find_one({



            "_id": object_id,



            "web_search.enabled": True,



        })



        if not document:



            raise HTTPException(



                status_code=404,



                detail="Web search activity not found.",



            )



        web_search = document.get("web_search") or {}



        results = web_search.get("results") or document.get("sources") or []



        search_item = serialize_admin_web_search(document)



        search_item["user"] = admin_conversation_user(



            document.get("user_id")



        )



        search_item["results"] = results



        search_item["sources"] = results



        search_item["error"] = web_search.get("error")



        return {



            "status": "success",



            "search": search_item,



        }



    except HTTPException:



        raise



    except PyMongoError as error:



        print("Admin get web search error:", error)



        raise HTTPException(



            status_code=500,



            detail="Unable to load web search details.",



        )



# ============================================================

# ADMIN - ANALYTICS

# ============================================================



def analytics_period(days: int):

    days = max(1, min(int(days), 365))

    now = utc_now()

    start = (now - timedelta(days=days - 1)).replace(

        hour=0, minute=0, second=0, microsecond=0

    )

    return days, start, now



def analytics_daily_counts(collection, query: dict, days: int, start: datetime):

    pipeline = [

        {"$match": query},

        {"$group": {

            "_id": {"$dateToString": {

                "format": "%Y-%m-%d",

                "date": "$created_at",

                "timezone": "UTC",

            }},

            "count": {"$sum": 1},

        }},

        {"$sort": {"_id": 1}},

    ]

    rows = list(collection.aggregate(pipeline))

    counts = {

        row["_id"]: int(row.get("count", 0) or 0)

        for row in rows if row.get("_id")

    }

    return [

        {

            "date": (start + timedelta(days=i)).strftime("%Y-%m-%d"),

            "count": counts.get(

                (start + timedelta(days=i)).strftime("%Y-%m-%d"), 0

            ),

        }

        for i in range(days)

    ]



def analytics_model_usage(query: dict):

    pipeline = [

        {"$match": query},

        {"$unwind": "$responses"},

        {"$group": {

            "_id": {

                "model_id": "$responses.model_id",

                "model": "$responses.model",

            },

            "requests": {"$sum": 1},

            "successful": {"$sum": {"$cond": [

                {"$eq": ["$responses.status", "success"]}, 1, 0

            ]}},

            "failed": {"$sum": {"$cond": [

                {"$eq": ["$responses.status", "success"]}, 0, 1

            ]}},

            "average_response_time": {"$avg": {"$cond": [

                {"$eq": ["$responses.status", "success"]},

                "$responses.response_time",

                None,

            ]}},

        }},

        {"$sort": {"requests": -1}},

    ]



    models = []

    for row in history_collection.aggregate(pipeline):

        key = row.get("_id") or {}

        models.append({

            "model_id": key.get("model_id") or "",

            "model": key.get("model") or key.get("model_id") or "Unknown",

            "requests": int(row.get("requests", 0) or 0),

            "successful": int(row.get("successful", 0) or 0),

            "failed": int(row.get("failed", 0) or 0),

            "average_response_time": round(

                float(row.get("average_response_time", 0) or 0), 3

            ),

        })

    return models



@router.get("/analytics/overview", summary="Analytics Overview")

async def get_admin_analytics_overview(

    days: int = Query(default=30, ge=1, le=365),

    admin=Depends(require_admin),

):

    try:

        days, start, now = analytics_period(days)

        period_query = {"created_at": {"$gte": start, "$lte": now}}



        response_pipeline = [

            {"$match": period_query},

            {"$unwind": "$responses"},

            {"$group": {

                "_id": None,

                "total": {"$sum": 1},

                "successful": {"$sum": {"$cond": [

                    {"$eq": ["$responses.status", "success"]}, 1, 0

                ]}},

                "failed": {"$sum": {"$cond": [

                    {"$eq": ["$responses.status", "success"]}, 0, 1

                ]}},

                "average_response_time": {"$avg": {"$cond": [

                    {"$eq": ["$responses.status", "success"]},

                    "$responses.response_time",

                    None,

                ]}},

            }},

        ]

        rows = list(history_collection.aggregate(response_pipeline))

        response_stats = rows[0] if rows else {}

        total_responses = int(response_stats.get("total", 0) or 0)

        successful = int(response_stats.get("successful", 0) or 0)

        failed = int(response_stats.get("failed", 0) or 0)

        models = analytics_model_usage(period_query)



        return {

            "status": "success",

            "period": {

                "days": days,

                "from": start.isoformat(),

                "to": now.isoformat(),

            },

            "users": {

                "total": users_collection.count_documents({}),

                "active": users_collection.count_documents(

                    {"is_active": {"$ne": False}}

                ),

                "new": users_collection.count_documents(period_query),

            },

            "activity": {

                "interactions": history_collection.count_documents(period_query),

                "comparisons": history_collection.count_documents({

                    **period_query,

                    "$or": [

                        {"interaction_type": "comparison"},

                        {"interaction_type": {"$exists": False}},

                    ],

                }),

                "chats": history_collection.count_documents({

                    **period_query, "interaction_type": "chat"

                }),

                "web_searches": history_collection.count_documents({

                    **period_query, "web_search.enabled": True

                }),

                "generated_images": image_history_collection.count_documents(

                    period_query

                ),

            },

            "responses": {

                "total": total_responses,

                "successful": successful,

                "failed": failed,

                "success_rate": round(

                    (successful / total_responses) * 100, 2

                ) if total_responses else 0,

                "average_response_time": round(

                    float(response_stats.get("average_response_time", 0) or 0), 3

                ),

            },

            "most_used_model": models[0] if models else None,

            "generated_at": now.isoformat(),

        }

    except PyMongoError as error:

        print("Admin analytics overview error:", error)

        raise HTTPException(

            status_code=500, detail="Unable to load analytics overview."

        )



@router.get("/analytics/activity", summary="Analytics Daily Activity")

async def get_admin_analytics_activity(

    days: int = Query(default=30, ge=1, le=365),

    admin=Depends(require_admin),

):

    try:

        days, start, now = analytics_period(days)

        period_query = {"created_at": {"$gte": start, "$lte": now}}



        interactions = analytics_daily_counts(

            history_collection, period_query, days, start

        )

        images = analytics_daily_counts(

            image_history_collection, period_query, days, start

        )

        searches = analytics_daily_counts(

            history_collection,

            {**period_query, "web_search.enabled": True},

            days,

            start,

        )

        users = analytics_daily_counts(

            users_collection, period_query, days, start

        )



        image_map = {x["date"]: x["count"] for x in images}

        search_map = {x["date"]: x["count"] for x in searches}

        user_map = {x["date"]: x["count"] for x in users}



        activity = [

            {

                "date": x["date"],

                "interactions": x["count"],

                "generated_images": image_map.get(x["date"], 0),

                "web_searches": search_map.get(x["date"], 0),

                "new_users": user_map.get(x["date"], 0),

            }

            for x in interactions

        ]



        return {

            "status": "success",

            "period": {

                "days": days,

                "from": start.isoformat(),

                "to": now.isoformat(),

            },

            "activity": activity,

        }

    except PyMongoError as error:

        print("Admin analytics activity error:", error)

        raise HTTPException(

            status_code=500, detail="Unable to load analytics activity."

        )



@router.get("/analytics/models", summary="Analytics Model Usage")

async def get_admin_analytics_models(

    days: int = Query(default=30, ge=1, le=365),

    admin=Depends(require_admin),

):

    try:

        days, start, now = analytics_period(days)

        query = {"created_at": {"$gte": start, "$lte": now}}

        models = analytics_model_usage(query)

        return {

            "status": "success",

            "period": {

                "days": days,

                "from": start.isoformat(),

                "to": now.isoformat(),

            },

            "models": models,

            "most_used_model": models[0] if models else None,

        }

    except PyMongoError as error:

        print("Admin analytics models error:", error)

        raise HTTPException(

            status_code=500, detail="Unable to load model analytics."

        )



@router.get("/analytics/users", summary="Analytics User Growth")

async def get_admin_analytics_users(

    days: int = Query(default=30, ge=1, le=365),

    admin=Depends(require_admin),

):

    try:

        days, start, now = analytics_period(days)

        query = {"created_at": {"$gte": start, "$lte": now}}

        growth = analytics_daily_counts(users_collection, query, days, start)



        provider_pipeline = [

            {"$group": {

                "_id": {"$ifNull": ["$auth_provider", "local"]},

                "count": {"$sum": 1},

            }},

            {"$sort": {"count": -1}},

        ]

        providers = [

            {

                "provider": row.get("_id") or "local",

                "count": int(row.get("count", 0) or 0),

            }

            for row in users_collection.aggregate(provider_pipeline)

        ]



        role_pipeline = [

            {"$group": {

                "_id": {"$ifNull": ["$role", "user"]},

                "count": {"$sum": 1},

            }},

            {"$sort": {"count": -1}},

        ]

        roles = [

            {

                "role": row.get("_id") or "user",

                "count": int(row.get("count", 0) or 0),

            }

            for row in users_collection.aggregate(role_pipeline)

        ]



        return {

            "status": "success",

            "period": {

                "days": days,

                "from": start.isoformat(),

                "to": now.isoformat(),

            },

            "growth": growth,

            "authentication_providers": providers,

            "roles": roles,

            "totals": {

                "users": users_collection.count_documents({}),

                "active": users_collection.count_documents(

                    {"is_active": {"$ne": False}}

                ),

                "disabled": users_collection.count_documents(

                    {"is_active": False}

                ),

                "verified": users_collection.count_documents(

                    {"email_verified": True}

                ),

            },

        }

    except PyMongoError as error:

        print("Admin analytics users error:", error)

        raise HTTPException(

            status_code=500, detail="Unable to load user analytics."

        )


# ============================================================
# ADMIN - SYSTEM HEALTH
# ============================================================

def _env_configured(*names: str) -> bool:
    """Return True when at least one named environment variable has a value."""
    return any(bool((os.getenv(name) or "").strip()) for name in names)


def _health_service(name: str, available: bool, detail: str | None = None) -> dict:
    return {
        "name": name,
        "status": "operational" if available else "unavailable",
        "available": available,
        "detail": detail,
    }


def _build_system_health_snapshot() -> dict:
    """Build a JSON-safe snapshot without making paid/external API requests."""
    checked_at = utc_now()
    started = time.perf_counter()

    database_status = "operational"
    database_error = None
    database_latency_ms = None
    try:
        db_started = time.perf_counter()
        database.command("ping")
        database_latency_ms = round((time.perf_counter() - db_started) * 1000, 2)
    except Exception as error:
        database_status = "down"
        database_error = str(error)

    try:
        counts = {
            "users": users_collection.count_documents({}),
            "conversations": history_collection.count_documents({}),
            "generated_images": image_history_collection.count_documents({}),
            "web_searches": history_collection.count_documents({"web_search.enabled": True}),
        }
    except Exception:
        counts = {
            "users": None,
            "conversations": None,
            "generated_images": None,
            "web_searches": None,
        }

    services = {
        "backend_api": {
            "name": "Backend API",
            "status": "operational",
            "available": True,
            "detail": "FastAPI admin service is responding.",
        },
        "database": {
            "name": "MongoDB",
            "status": database_status,
            "available": database_status == "operational",
            "latency_ms": database_latency_ms,
            "detail": database_error or "MongoDB ping completed successfully.",
        },
        "authentication": _health_service(
            "Authentication",
            True,
            "Authentication database and admin authorization are configured.",
        ),
        "gemini": _health_service(
            "Gemini",
            _env_configured("GEMINI_API_KEY", "GOOGLE_API_KEY"),
            "API key configured" if _env_configured("GEMINI_API_KEY", "GOOGLE_API_KEY") else "API key not configured",
        ),
        "openrouter": _health_service(
            "OpenRouter",
            _env_configured("OPENROUTER_API_KEY"),
            "API key configured" if _env_configured("OPENROUTER_API_KEY") else "API key not configured",
        ),
        "web_search": _health_service(
            "Web Search",
            _env_configured("TAVILY_API_KEY", "SERPER_API_KEY", "SERPAPI_API_KEY", "BRAVE_SEARCH_API_KEY"),
            "Search provider key detected" if _env_configured("TAVILY_API_KEY", "SERPER_API_KEY", "SERPAPI_API_KEY", "BRAVE_SEARCH_API_KEY") else "No known search provider key detected",
        ),
        "image_generation": _health_service(
            "Image Generation",
            _env_configured("GEMINI_API_KEY", "GOOGLE_API_KEY", "OPENAI_API_KEY", "HF_TOKEN", "HUGGINGFACE_API_KEY"),
            "Image-generation credential detected" if _env_configured("GEMINI_API_KEY", "GOOGLE_API_KEY", "OPENAI_API_KEY", "HF_TOKEN", "HUGGINGFACE_API_KEY") else "No known image-generation credential detected",
        ),
        "document_analysis": {
            "name": "Document Analysis",
            "status": "operational",
            "available": True,
            "detail": "Document processing is installed in the backend application.",
        },
    }

    critical = [services["backend_api"], services["database"], services["authentication"]]
    if any(item["status"] == "down" for item in critical):
        overall = "down"
    elif any(item["status"] != "operational" for item in services.values()):
        overall = "degraded"
    else:
        overall = "operational"

    response_time_ms = round((time.perf_counter() - started) * 1000, 2)
    return {
        "overall_status": overall,
        "checked_at": checked_at,
        "response_time_ms": response_time_ms,
        "runtime": {
            "python": platform.python_version(),
            "platform": platform.system(),
            "platform_release": platform.release(),
        },
        "services": services,
        "counts": counts,
    }


@router.get("/system-health", summary="System Health")
async def get_admin_system_health(admin=Depends(require_admin)):
    """Return the latest health snapshot and save it for the health timeline."""
    try:
        snapshot = _build_system_health_snapshot()
        history_document = {
            **snapshot,
            "created_at": snapshot["checked_at"],
            "admin_id": str(admin.get("_id") or ""),
        }
        admin_health_history_collection.insert_one(history_document)

        # Keep this collection bounded so health checks cannot grow forever.
        total = admin_health_history_collection.count_documents({})
        if total > 1000:
            old_ids = [
                row["_id"]
                for row in admin_health_history_collection.find({}, {"_id": 1})
                .sort("created_at", 1)
                .limit(total - 1000)
            ]
            if old_ids:
                admin_health_history_collection.delete_many({"_id": {"$in": old_ids}})

        snapshot["checked_at"] = serialize_datetime(snapshot["checked_at"])
        return {"status": "success", "health": snapshot}
    except PyMongoError as error:
        print("Admin system health database error:", error)
        raise HTTPException(status_code=500, detail="Unable to load system health.")


@router.get("/system-health/history", summary="System Health History")
async def get_admin_system_health_history(
    limit: int = Query(default=50, ge=1, le=200),
    admin=Depends(require_admin),
):
    """Return recent health snapshots for timeline/latency visualizations."""
    try:
        cursor = (
            admin_health_history_collection.find({}, {"admin_id": 0})
            .sort("created_at", -1)
            .limit(limit)
        )
        items = []
        for document in cursor:
            document["id"] = str(document.pop("_id"))
            document["checked_at"] = serialize_datetime(document.get("checked_at"))
            document["created_at"] = serialize_datetime(document.get("created_at"))
            items.append(document)
        items.reverse()
        return {
            "status": "success",
            "history": items,
            "count": len(items),
        }
    except PyMongoError as error:
        print("Admin system health history error:", error)
        raise HTTPException(status_code=500, detail="Unable to load system health history.")


# ============================================================
# ADMIN - REPORTS
# ============================================================

class GenerateAdminReportRequest(BaseModel):
    report_type: Literal[
        "summary",
        "users",
        "activity",
        "models",
        "conversations",
        "web_search",
        "images",
        "system_health",
    ] = "summary"
    days: int = 30
    title: str | None = None


def _report_period(days: int):
    days = max(1, min(int(days), 365))
    now = utc_now()
    start = (now - timedelta(days=days - 1)).replace(
        hour=0,
        minute=0,
        second=0,
        microsecond=0,
    )
    return days, start, now


def _serialize_admin_report(document: dict) -> dict:
    return {
        "id": str(document.get("_id", "")),
        "report_type": document.get("report_type") or "summary",
        "title": document.get("title") or "Admin Report",
        "days": int(document.get("days", 30) or 30),
        "period": document.get("period") or {},
        "summary": document.get("summary") or {},
        "generated_by": document.get("generated_by") or {},
        "created_at": serialize_datetime(document.get("created_at")),
    }


def _report_user_summary(start: datetime, now: datetime) -> dict:
    period_query = {
        "created_at": {
            "$gte": start,
            "$lte": now,
        }
    }

    return {
        "total": users_collection.count_documents({}),
        "active": users_collection.count_documents(
            {"is_active": {"$ne": False}}
        ),
        "disabled": users_collection.count_documents(
            {"is_active": False}
        ),
        "admins": users_collection.count_documents(
            {"role": "admin"}
        ),
        "verified": users_collection.count_documents(
            {"email_verified": True}
        ),
        "new_in_period": users_collection.count_documents(
            period_query
        ),
    }


def _report_response_summary(period_query: dict) -> dict:
    pipeline = [
        {"$match": period_query},
        {"$unwind": "$responses"},
        {
            "$group": {
                "_id": None,
                "total": {"$sum": 1},
                "successful": {
                    "$sum": {
                        "$cond": [
                            {"$eq": ["$responses.status", "success"]},
                            1,
                            0,
                        ]
                    }
                },
                "failed": {
                    "$sum": {
                        "$cond": [
                            {"$eq": ["$responses.status", "success"]},
                            0,
                            1,
                        ]
                    }
                },
                "average_response_time": {
                    "$avg": {
                        "$cond": [
                            {"$eq": ["$responses.status", "success"]},
                            "$responses.response_time",
                            None,
                        ]
                    }
                },
            }
        },
    ]

    rows = list(history_collection.aggregate(pipeline))
    row = rows[0] if rows else {}

    total = int(row.get("total", 0) or 0)
    successful = int(row.get("successful", 0) or 0)
    failed = int(row.get("failed", 0) or 0)

    return {
        "total": total,
        "successful": successful,
        "failed": failed,
        "success_rate": round(
            (successful / total) * 100,
            2,
        ) if total else 0,
        "average_response_time": round(
            float(row.get("average_response_time", 0) or 0),
            3,
        ),
    }


def _build_admin_report(report_type: str, days: int) -> dict:
    days, start, now = _report_period(days)

    period_query = {
        "created_at": {
            "$gte": start,
            "$lte": now,
        }
    }

    users = _report_user_summary(start, now)

    activity = {
        "interactions": history_collection.count_documents(
            period_query
        ),
        "comparisons": history_collection.count_documents(
            {
                **period_query,
                "$or": [
                    {"interaction_type": "comparison"},
                    {"interaction_type": {"$exists": False}},
                ],
            }
        ),
        "chats": history_collection.count_documents(
            {
                **period_query,
                "interaction_type": "chat",
            }
        ),
        "web_searches": history_collection.count_documents(
            {
                **period_query,
                "web_search.enabled": True,
            }
        ),
        "generated_images": image_history_collection.count_documents(
            period_query
        ),
    }

    responses = _report_response_summary(period_query)
    models = analytics_model_usage(period_query)

    web_search_total = activity["web_searches"]
    web_search_success = history_collection.count_documents(
        {
            **period_query,
            "web_search.enabled": True,
            "web_search.status": {
                "$in": ["success", "successful", "completed", "ok"]
            },
        }
    )
    web_search_failed = history_collection.count_documents(
        {
            **period_query,
            "web_search.enabled": True,
            "web_search.status": {
                "$in": ["failed", "error", "unavailable"]
            },
        }
    )

    health_rows = list(
        admin_health_history_collection.find(
            {
                "created_at": {
                    "$gte": start,
                    "$lte": now,
                }
            },
            {
                "overall_status": 1,
                "response_time_ms": 1,
                "created_at": 1,
            },
        ).sort("created_at", -1)
    )

    health_latency = [
        float(row.get("response_time_ms", 0) or 0)
        for row in health_rows
        if row.get("response_time_ms") is not None
    ]

    health = {
        "checks": len(health_rows),
        "operational": sum(
            1 for row in health_rows
            if row.get("overall_status") == "operational"
        ),
        "degraded": sum(
            1 for row in health_rows
            if row.get("overall_status") == "degraded"
        ),
        "down": sum(
            1 for row in health_rows
            if row.get("overall_status") == "down"
        ),
        "average_response_time_ms": round(
            sum(health_latency) / len(health_latency),
            2,
        ) if health_latency else 0,
    }

    complete = {
        "users": users,
        "activity": activity,
        "responses": responses,
        "models": models,
        "web_search": {
            "total": web_search_total,
            "successful": web_search_success,
            "failed": web_search_failed,
            "other": max(
                web_search_total - web_search_success - web_search_failed,
                0,
            ),
        },
        "images": {
            "generated": activity["generated_images"],
        },
        "system_health": health,
    }

    if report_type == "users":
        data = {"users": users}
    elif report_type == "activity":
        data = {
            "activity": activity,
            "responses": responses,
        }
    elif report_type == "models":
        data = {
            "models": models,
            "responses": responses,
        }
    elif report_type == "conversations":
        data = {
            "conversations": {
                "total": activity["interactions"],
                "comparisons": activity["comparisons"],
                "chats": activity["chats"],
            },
            "responses": responses,
        }
    elif report_type == "web_search":
        data = {"web_search": complete["web_search"]}
    elif report_type == "images":
        data = {"images": complete["images"]}
    elif report_type == "system_health":
        data = {"system_health": health}
    else:
        data = complete

    return {
        "report_type": report_type,
        "days": days,
        "period": {
            "from": start.isoformat(),
            "to": now.isoformat(),
        },
        "data": data,
        "generated_at": now.isoformat(),
    }


@router.get("/reports/summary", summary="Reports Summary")
async def get_admin_reports_summary(
    days: int = Query(default=30, ge=1, le=365),
    admin=Depends(require_admin),
):
    try:
        report = _build_admin_report("summary", days)

        return {
            "status": "success",
            "report": report,
            "saved_reports": admin_reports_collection.count_documents({}),
        }

    except PyMongoError as error:
        print("Admin reports summary error:", error)
        raise HTTPException(
            status_code=500,
            detail="Unable to load report summary.",
        )


@router.get("/reports", summary="List Generated Reports")
async def get_admin_reports(
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=20, ge=1, le=100),
    report_type: str | None = Query(default=None, max_length=50),
    admin=Depends(require_admin),
):
    try:
        query = {}

        if report_type and report_type != "all":
            query["report_type"] = report_type

        total = admin_reports_collection.count_documents(query)
        total_pages = math.ceil(total / limit) if total else 0

        cursor = (
            admin_reports_collection
            .find(query)
            .sort("created_at", -1)
            .skip((page - 1) * limit)
            .limit(limit)
        )

        reports = [
            _serialize_admin_report(document)
            for document in cursor
        ]

        return {
            "status": "success",
            "reports": reports,
            "pagination": {
                "page": page,
                "limit": limit,
                "total": total,
                "total_pages": total_pages,
                "has_previous": page > 1,
                "has_next": page < total_pages if total_pages else False,
            },
        }

    except PyMongoError as error:
        print("Admin reports list error:", error)
        raise HTTPException(
            status_code=500,
            detail="Unable to load reports.",
        )


@router.post("/reports/generate", summary="Generate Admin Report")
async def generate_admin_report(
    request: GenerateAdminReportRequest,
    admin=Depends(require_admin),
):
    try:
        days = max(1, min(int(request.days), 365))
        generated = _build_admin_report(
            request.report_type,
            days,
        )

        default_titles = {
            "summary": "Admin Summary Report",
            "users": "User Activity Report",
            "activity": "Platform Activity Report",
            "models": "AI Model Usage Report",
            "conversations": "Conversations Report",
            "web_search": "Web Search Report",
            "images": "Image Generation Report",
            "system_health": "System Health Report",
        }

        title = (
            (request.title or "").strip()
            or default_titles.get(request.report_type, "Admin Report")
        )

        document = {
            "report_type": request.report_type,
            "title": title,
            "days": days,
            "period": generated["period"],
            "summary": generated["data"],
            "generated_by": {
                "id": str(admin.get("_id") or ""),
                "name": (
                    admin.get("name")
                    or admin.get("email")
                    or "Administrator"
                ),
                "email": admin.get("email"),
            },
            "created_at": utc_now(),
        }

        result = admin_reports_collection.insert_one(document)
        document["_id"] = result.inserted_id

        return {
            "status": "success",
            "message": "Report generated successfully.",
            "report": {
                **_serialize_admin_report(document),
                "data": generated["data"],
            },
        }

    except PyMongoError as error:
        print("Admin report generation error:", error)
        raise HTTPException(
            status_code=500,
            detail="Unable to generate report.",
        )


@router.get("/reports/{report_id}", summary="Get Generated Report")
async def get_admin_report(
    report_id: str,
    admin=Depends(require_admin),
):
    try:
        object_id = ObjectId(report_id)
    except Exception:
        raise HTTPException(
            status_code=400,
            detail="Invalid report ID.",
        )

    try:
        document = admin_reports_collection.find_one(
            {"_id": object_id}
        )

        if not document:
            raise HTTPException(
                status_code=404,
                detail="Report not found.",
            )

        report = _serialize_admin_report(document)
        report["data"] = document.get("summary") or {}

        return {
            "status": "success",
            "report": report,
        }

    except HTTPException:
        raise

    except PyMongoError as error:
        print("Admin get report error:", error)
        raise HTTPException(
            status_code=500,
            detail="Unable to load report.",
        )


@router.delete("/reports/{report_id}", summary="Delete Generated Report")
async def delete_admin_report(
    report_id: str,
    admin=Depends(require_admin),
):
    try:
        object_id = ObjectId(report_id)
    except Exception:
        raise HTTPException(
            status_code=400,
            detail="Invalid report ID.",
        )

    try:
        result = admin_reports_collection.delete_one(
            {"_id": object_id}
        )

        if result.deleted_count != 1:
            raise HTTPException(
                status_code=404,
                detail="Report not found.",
            )

        return {
            "status": "success",
            "message": "Report deleted successfully.",
            "report_id": report_id,
        }

    except HTTPException:
        raise

    except PyMongoError as error:
        print("Admin delete report error:", error)
        raise HTTPException(
            status_code=500,
            detail="Unable to delete report.",
        )


# ============================================================
# ADMIN - SETTINGS
# ============================================================

admin_settings_collection = database["admin_settings"]
admin_audit_collection = database["admin_audit_logs"]

ADMIN_SETTINGS_ID = "global"


def _default_admin_settings() -> dict:
    return {
        "general": {
            "application_name": "Multi AI Comparator",
            "maintenance_mode": False,
            "registration_enabled": True,
        },
        "ai": {
            "default_model": "auto",
            "max_models_per_comparison": 5,
            "default_comparison_mode": "balanced",
        },
        "features": {
            "web_search": True,
            "image_generation": True,
            "file_uploads": True,
            "document_analysis": True,
        },
        "security": {
            "require_email_verification": False,
            "session_timeout_minutes": 1440,
            "max_login_attempts": 5,
        },
        "usage_limits": {
            "requests_per_user_per_day": 100,
            "uploads_per_user_per_day": 20,
            "images_per_user_per_day": 20,
            "max_upload_size_mb": 20,
        },
    }


def _deep_merge_settings(base: dict, updates: dict) -> dict:
    result = dict(base)

    for key, value in (updates or {}).items():
        if (
            isinstance(value, dict)
            and isinstance(result.get(key), dict)
        ):
            result[key] = _deep_merge_settings(
                result[key],
                value,
            )
        else:
            result[key] = value

    return result


def _validate_admin_settings(settings: dict) -> dict:
    allowed_sections = {
        "general",
        "ai",
        "features",
        "security",
        "usage_limits",
    }

    unknown_sections = set(settings.keys()) - allowed_sections
    if unknown_sections:
        raise HTTPException(
            status_code=422,
            detail=(
                "Unknown settings section(s): "
                + ", ".join(sorted(unknown_sections))
            ),
        )

    general = settings.get("general", {})
    if not str(general.get("application_name", "")).strip():
        raise HTTPException(
            status_code=422,
            detail="Application name cannot be empty.",
        )

    ai = settings.get("ai", {})
    max_models = int(ai.get("max_models_per_comparison", 5))
    if not 1 <= max_models <= 20:
        raise HTTPException(
            status_code=422,
            detail="max_models_per_comparison must be between 1 and 20.",
        )

    security = settings.get("security", {})
    timeout = int(security.get("session_timeout_minutes", 1440))
    attempts = int(security.get("max_login_attempts", 5))

    if not 5 <= timeout <= 43200:
        raise HTTPException(
            status_code=422,
            detail="session_timeout_minutes must be between 5 and 43200.",
        )

    if not 1 <= attempts <= 20:
        raise HTTPException(
            status_code=422,
            detail="max_login_attempts must be between 1 and 20.",
        )

    limits = settings.get("usage_limits", {})
    numeric_limits = {
        "requests_per_user_per_day": (1, 100000),
        "uploads_per_user_per_day": (0, 10000),
        "images_per_user_per_day": (0, 10000),
        "max_upload_size_mb": (1, 500),
    }

    for key, (minimum, maximum) in numeric_limits.items():
        value = int(limits.get(key, minimum))
        if not minimum <= value <= maximum:
            raise HTTPException(
                status_code=422,
                detail=f"{key} must be between {minimum} and {maximum}.",
            )

    return settings


def _serialize_admin_settings(document: dict | None) -> dict:
    defaults = _default_admin_settings()

    if not document:
        return {
            **defaults,
            "version": 1,
            "updated_at": None,
            "updated_by": None,
        }

    stored = {
        key: document.get(key, {})
        for key in defaults.keys()
    }
    merged = _deep_merge_settings(defaults, stored)

    return {
        **merged,
        "version": int(document.get("version", 1) or 1),
        "updated_at": serialize_datetime(
            document.get("updated_at")
        ),
        "updated_by": document.get("updated_by"),
    }


def _admin_identity(admin: dict) -> dict:
    return {
        "id": str(admin.get("_id") or ""),
        "name": (
            admin.get("name")
            or admin.get("email")
            or "Administrator"
        ),
        "email": admin.get("email"),
    }


def _write_settings_audit(
    admin: dict,
    action: str,
    before: dict | None,
    after: dict,
):
    try:
        admin_audit_collection.insert_one({
            "action": action,
            "category": "settings",
            "admin": _admin_identity(admin),
            "before": before,
            "after": after,
            "created_at": utc_now(),
        })
    except PyMongoError as error:
        # Settings updates should not fail only because audit logging failed.
        print("Admin settings audit error:", error)


class UpdateAdminSettingsRequest(BaseModel):
    general: dict | None = None
    ai: dict | None = None
    features: dict | None = None
    security: dict | None = None
    usage_limits: dict | None = None


@router.get("/settings", summary="Get Admin Settings")
async def get_admin_settings(
    admin=Depends(require_admin),
):
    try:
        document = admin_settings_collection.find_one(
            {"_id": ADMIN_SETTINGS_ID}
        )

        return {
            "status": "success",
            "settings": _serialize_admin_settings(document),
        }

    except PyMongoError as error:
        print("Admin settings load error:", error)
        raise HTTPException(
            status_code=500,
            detail="Unable to load administrator settings.",
        )


@router.patch("/settings", summary="Update Admin Settings")
async def update_admin_settings(
    request: UpdateAdminSettingsRequest,
    admin=Depends(require_admin),
):
    try:
        existing = admin_settings_collection.find_one(
            {"_id": ADMIN_SETTINGS_ID}
        )
        before = _serialize_admin_settings(existing)

        if hasattr(request, "model_dump"):
            changes = request.model_dump(exclude_none=True)
        else:
            changes = request.dict(exclude_none=True)

        if not changes:
            raise HTTPException(
                status_code=400,
                detail="No settings changes were provided.",
            )

        editable_before = {
            key: before[key]
            for key in _default_admin_settings().keys()
        }

        merged = _deep_merge_settings(
            editable_before,
            changes,
        )
        merged = _validate_admin_settings(merged)

        next_version = int(before.get("version", 1) or 1) + 1
        now = utc_now()
        updated_by = _admin_identity(admin)

        document = {
            "_id": ADMIN_SETTINGS_ID,
            **merged,
            "version": next_version,
            "updated_at": now,
            "updated_by": updated_by,
        }

        admin_settings_collection.replace_one(
            {"_id": ADMIN_SETTINGS_ID},
            document,
            upsert=True,
        )

        after = _serialize_admin_settings(document)
        _write_settings_audit(
            admin,
            "settings.updated",
            before,
            after,
        )

        return {
            "status": "success",
            "message": "Administrator settings saved successfully.",
            "settings": after,
        }

    except HTTPException:
        raise

    except (TypeError, ValueError) as error:
        raise HTTPException(
            status_code=422,
            detail=f"Invalid settings value: {error}",
        )

    except PyMongoError as error:
        print("Admin settings update error:", error)
        raise HTTPException(
            status_code=500,
            detail="Unable to update administrator settings.",
        )


@router.post("/settings/reset", summary="Reset Admin Settings")
async def reset_admin_settings(
    admin=Depends(require_admin),
):
    try:
        existing = admin_settings_collection.find_one(
            {"_id": ADMIN_SETTINGS_ID}
        )
        before = _serialize_admin_settings(existing)

        defaults = _default_admin_settings()
        now = utc_now()
        next_version = int(before.get("version", 1) or 1) + 1
        updated_by = _admin_identity(admin)

        document = {
            "_id": ADMIN_SETTINGS_ID,
            **defaults,
            "version": next_version,
            "updated_at": now,
            "updated_by": updated_by,
        }

        admin_settings_collection.replace_one(
            {"_id": ADMIN_SETTINGS_ID},
            document,
            upsert=True,
        )

        after = _serialize_admin_settings(document)
        _write_settings_audit(
            admin,
            "settings.reset",
            before,
            after,
        )

        return {
            "status": "success",
            "message": "Administrator settings reset to defaults.",
            "settings": after,
        }

    except PyMongoError as error:
        print("Admin settings reset error:", error)
        raise HTTPException(
            status_code=500,
            detail="Unable to reset administrator settings.",
        )

