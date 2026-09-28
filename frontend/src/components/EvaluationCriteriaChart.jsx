import React from "react";


// ============================================================
// EVALUATION CRITERIA
// ============================================================
//
// These names match backend/services/evaluation_service.py.
//
// Current backend criteria:
//
// 1. Relevance
// 2. Completeness
// 3. Clarity
// 4. Structure
// 5. Conciseness
//
// ============================================================

const CRITERIA = [
  {
    key: "relevance",
    scoreKey: "relevance_score",
    label: "Relevance",
    description:
      "How closely the response addresses the user's prompt.",
  },
  {
    key: "completeness",
    scoreKey: "completeness_score",
    label: "Completeness",
    description:
      "How sufficiently the response covers the requested information.",
  },
  {
    key: "clarity",
    scoreKey: "clarity_score",
    label: "Clarity",
    description:
      "Readability and ease of understanding of the response.",
  },
  {
    key: "structure",
    scoreKey: "structure_score",
    label: "Structure",
    description:
      "Organization and formatting quality of the response.",
  },
  {
    key: "conciseness",
    scoreKey: "conciseness_score",
    label: "Conciseness",
    description:
      "How efficiently the response communicates without unnecessary repetition.",
  },
];


// ============================================================
// MODEL NAME
// ============================================================

function getModelName(item) {
  return (
    item?.model ||
    item?.model_name ||
    item?.name ||
    "AI Model"
  );
}


// ============================================================
// NUMBER CONVERSION
// ============================================================

function toNumber(value) {
  if (
    value === null ||
    value === undefined ||
    value === ""
  ) {
    return null;
  }

  const number = Number(value);

  return Number.isFinite(number)
    ? number
    : null;
}


// ============================================================
// GET CRITERION SCORE
// ============================================================

function getCriterionScore(
  item,
  criterion
) {
  if (!item) {
    return null;
  }

  const {
    key,
    scoreKey,
  } = criterion;


  /*
   * Primary structures returned by the current backend:
   *
   * item.evaluation.relevance_score
   * item.scores.relevance_score
   *
   * Additional structures are supported so the component
   * remains compatible if the backend representation changes.
   */

  const candidates = [

    // Current evaluation_service.py
    item?.evaluation?.[scoreKey],
    item?.scores?.[scoreKey],

    // Possible top-level score
    item?.[scoreKey],

    // Non-suffixed compatibility
    item?.evaluation?.[key],
    item?.scores?.[key],
    item?.[key],

    // Other possible containers
    item?.criteria?.[scoreKey],
    item?.criteria?.[key],

    item?.metrics?.[scoreKey],
    item?.metrics?.[key],

    item?.evaluation
      ?.criteria?.[scoreKey],

    item?.evaluation
      ?.criteria?.[key],

    item?.evaluation
      ?.metrics?.[scoreKey],

    item?.evaluation
      ?.metrics?.[key],
  ];


  for (const candidate of candidates) {
    const number =
      toNumber(candidate);

    if (number !== null) {
      return number;
    }
  }


  return null;
}


// ============================================================
// OVERALL SCORE
// ============================================================

function getOverallScore(item) {
  const candidates = [
    item?.overall_score,
    item?.final_score,
    item?.evaluation?.overall_score,
    item?.scores?.overall_score,
    item?.score,
  ];


  for (const candidate of candidates) {
    const number =
      toNumber(candidate);

    if (number !== null) {
      return number;
    }
  }


  return null;
}


// ============================================================
// SCORE LABEL
// ============================================================

function getScoreLabel(score) {
  if (score === null) {
    return "Unavailable";
  }

  if (score >= 9) {
    return "Excellent";
  }

  if (score >= 8) {
    return "Very Good";
  }

  if (score >= 7) {
    return "Good";
  }

  if (score >= 6) {
    return "Fair";
  }

  if (score >= 5) {
    return "Average";
  }

  return "Needs Improvement";
}


// ============================================================
// SCORE → PERCENTAGE
// ============================================================

function scoreToPercentage(score) {
  if (score === null) {
    return 0;
  }

  // Current backend uses 0–10.

  if (score <= 10) {
    return Math.max(
      0,
      Math.min(
        100,
        score * 10
      )
    );
  }


  // Future compatibility for 0–100 values.

  return Math.max(
    0,
    Math.min(
      100,
      score
    )
  );
}


// ============================================================
// FORMAT SCORE
// ============================================================

function formatScore(score) {
  if (score === null) {
    return "—";
  }

  return score.toFixed(2);
}


// ============================================================
// AVAILABLE DATA
// ============================================================

function hasAnyCriteria(models) {
  return models.some(
    (model) =>
      CRITERIA.some(
        (criterion) =>
          getCriterionScore(
            model,
            criterion
          ) !== null
      )
  );
}


// ============================================================
// BEST MODEL FOR CRITERION
// ============================================================

function getBestScore(
  models,
  criterion
) {
  const availableScores =
    models
      .map((model) =>
        getCriterionScore(
          model,
          criterion
        )
      )
      .filter(
        (score) =>
          score !== null
      );


  if (
    availableScores.length === 0
  ) {
    return null;
  }


  return Math.max(
    ...availableScores
  );
}


// ============================================================
// MAIN COMPONENT
// ============================================================

function EvaluationCriteriaChart({
  responses = [],
  ranking = [],
}) {

  // ==========================================================
  // MODEL SOURCE
  // ==========================================================

  const models =
    Array.isArray(ranking) &&
    ranking.length > 0
      ? ranking
      : Array.isArray(responses)
      ? responses.filter(
          (item) =>
            item &&
            !item.error &&
            item.response
        )
      : [];


  // ==========================================================
  // EMPTY
  // ==========================================================

  if (models.length === 0) {
    return (

      <div style={styles.emptyCard}>

        <div style={styles.emptyIcon}>
          📊
        </div>

        <strong>
          No evaluation data
        </strong>

        <p style={styles.emptyText}>
          Run an AI comparison to generate
          evaluation scores.
        </p>

      </div>

    );
  }


  // ==========================================================
  // NO CRITERION DATA
  // ==========================================================

  if (!hasAnyCriteria(models)) {
    return (

      <div style={styles.emptyCard}>

        <div style={styles.emptyIcon}>
          📊
        </div>

        <strong>
          Criterion scores are not available
        </strong>

        <p style={styles.emptyText}>
          The comparison contains model
          responses, but the five evaluation
          criterion scores were not found.
        </p>

      </div>

    );
  }


  // ==========================================================
  // RENDER
  // ==========================================================

  return (

    <div style={styles.wrapper}>


      {/* ======================================================
          CRITERIA INFORMATION
      ====================================================== */}

      <div style={styles.infoBar}>

        <div>

          <strong style={styles.infoTitle}>
            Local Multi-Criteria Evaluation
          </strong>

          <p style={styles.infoText}>
            Each successful AI response is
            evaluated on a 0–10 scale using
            five criteria.
          </p>

        </div>


        <div style={styles.scaleBadge}>
          Score Range: 0–10
        </div>

      </div>


      {/* ======================================================
          SCORE TABLE
      ====================================================== */}

      <div style={styles.tableCard}>

        <div style={styles.tableScroll}>

          <table style={styles.table}>

            <thead>

              <tr>

                <th style={styles.firstHeader}>
                  Evaluation Criterion
                </th>


                {models.map(
                  (model, index) => (

                    <th
                      key={
                        `header-${index}`
                      }
                      style={styles.header}
                    >
                      {getModelName(model)}
                    </th>

                  )
                )}

              </tr>

            </thead>


            <tbody>

              {CRITERIA.map(
                (criterion) => {

                  const bestScore =
                    getBestScore(
                      models,
                      criterion
                    );


                  return (

                    <tr
                      key={
                        criterion.key
                      }
                    >

                      <td
                        style={
                          styles.criterionCell
                        }
                      >

                        <strong
                          style={
                            styles.criterionName
                          }
                        >
                          {criterion.label}
                        </strong>


                        <span
                          style={
                            styles.criterionDescription
                          }
                        >
                          {
                            criterion.description
                          }
                        </span>

                      </td>


                      {models.map(
                        (
                          model,
                          modelIndex
                        ) => {

                          const score =
                            getCriterionScore(
                              model,
                              criterion
                            );


                          const isBest =
                            score !== null &&
                            bestScore !== null &&
                            score === bestScore;


                          return (

                            <td
                              key={
                                `${criterion.key}-${modelIndex}`
                              }
                              style={
                                styles.scoreCell
                              }
                            >

                              <span
                                style={
                                  score === null
                                    ? styles.missingScore
                                    : isBest
                                    ? styles.bestScoreBadge
                                    : styles.scoreBadge
                                }
                              >

                                {formatScore(
                                  score
                                )}

                                {isBest && (
                                  <span
                                    style={
                                      styles.bestIndicator
                                    }
                                  >
                                    ★
                                  </span>
                                )}

                              </span>

                            </td>

                          );

                        }
                      )}

                    </tr>

                  );

                }
              )}


              {/* ==============================================
                  OVERALL SCORE
              ============================================== */}

              <tr>

                <td
                  style={
                    styles.overallCriterionCell
                  }
                >

                  <strong>
                    Overall Score
                  </strong>

                  <span
                    style={
                      styles.criterionDescription
                    }
                  >
                    Weighted final evaluation
                    score.
                  </span>

                </td>


                {models.map(
                  (
                    model,
                    index
                  ) => {

                    const score =
                      getOverallScore(
                        model
                      );


                    return (

                      <td
                        key={
                          `overall-${index}`
                        }
                        style={
                          styles.overallScoreCell
                        }
                      >

                        <strong
                          style={
                            styles.overallScore
                          }
                        >
                          {formatScore(
                            score
                          )}
                        </strong>

                      </td>

                    );

                  }
                )}

              </tr>

            </tbody>

          </table>

        </div>

      </div>


      {/* ======================================================
          MODEL OVERVIEW
      ====================================================== */}

      <div style={styles.modelGrid}>

        {models.map(
          (model, index) => {

            const overall =
              getOverallScore(model);


            return (

              <div
                key={
                  `model-summary-${index}`
                }
                style={
                  styles.modelSummaryCard
                }
              >

                <div
                  style={
                    styles.modelSummaryHeader
                  }
                >

                  <div>

                    <div
                      style={
                        styles.modelRank
                      }
                    >
                      MODEL {index + 1}
                    </div>


                    <strong
                      style={
                        styles.modelSummaryName
                      }
                    >
                      {getModelName(
                        model
                      )}
                    </strong>

                  </div>


                  <div
                    style={
                      styles.overallBadge
                    }
                  >
                    {formatScore(
                      overall
                    )}
                  </div>

                </div>


                <div
                  style={
                    styles.overallProgress
                  }
                >

                  <div
                    style={{
                      ...styles.overallProgressFill,

                      width:
                        `${scoreToPercentage(
                          overall
                        )}%`,
                    }}
                  />

                </div>


                <div
                  style={
                    styles.modelScoreLabel
                  }
                >
                  {getScoreLabel(
                    overall
                  )}
                </div>

              </div>

            );

          }
        )}

      </div>


      {/* ======================================================
          CRITERIA VISUALIZATION
      ====================================================== */}

      <div style={styles.criteriaList}>

        {CRITERIA.map(
          (criterion) => {

            const criterionHasData =
              models.some(
                (model) =>
                  getCriterionScore(
                    model,
                    criterion
                  ) !== null
              );


            if (!criterionHasData) {
              return null;
            }


            const bestScore =
              getBestScore(
                models,
                criterion
              );


            return (

              <div
                key={
                  `chart-${criterion.key}`
                }
                style={
                  styles.criteriaCard
                }
              >

                {/* ============================================
                    CRITERION HEADER
                ============================================ */}

                <div
                  style={
                    styles.criteriaHeader
                  }
                >

                  <div>

                    <h3
                      style={
                        styles.criteriaTitle
                      }
                    >
                      {criterion.label}
                    </h3>


                    <p
                      style={
                        styles.criteriaSubtitle
                      }
                    >
                      {
                        criterion.description
                      }
                    </p>

                  </div>


                  <span
                    style={
                      styles.criteriaScale
                    }
                  >
                    / 10
                  </span>

                </div>


                {/* ============================================
                    MODEL BARS
                ============================================ */}

                <div style={styles.bars}>

                  {models.map(
                    (
                      model,
                      index
                    ) => {

                      const score =
                        getCriterionScore(
                          model,
                          criterion
                        );


                      const percentage =
                        scoreToPercentage(
                          score
                        );


                      const isBest =
                        score !== null &&
                        bestScore !== null &&
                        score === bestScore;


                      return (

                        <div
                          key={
                            `${criterion.key}-bar-${index}`
                          }
                          style={
                            styles.barRow
                          }
                        >

                          <div
                            style={
                              styles.barHeader
                            }
                          >

                            <div
                              style={
                                styles.modelNameWrapper
                              }
                            >

                              <span
                                style={
                                  styles.modelName
                                }
                              >
                                {getModelName(
                                  model
                                )}
                              </span>


                              {isBest && (

                                <span
                                  style={
                                    styles.bestLabel
                                  }
                                >
                                  BEST
                                </span>

                              )}

                            </div>


                            <strong
                              style={
                                isBest
                                  ? styles.bestScoreValue
                                  : styles.scoreValue
                              }
                            >
                              {formatScore(
                                score
                              )}
                            </strong>

                          </div>


                          <div
                            style={
                              styles.track
                            }
                          >

                            {score !==
                              null && (

                              <div
                                style={{
                                  ...styles.fill,

                                  width:
                                    `${percentage}%`,
                                }}
                              />

                            )}

                          </div>

                        </div>

                      );

                    }
                  )}

                </div>

              </div>

            );

          }
        )}

      </div>


      {/* ======================================================
          WEIGHTS
      ====================================================== */}

      <div style={styles.weightsCard}>

        <div style={styles.weightsHeader}>

          <div>

            <h3 style={styles.weightsTitle}>
              Evaluation Weights
            </h3>

            <p style={styles.weightsDescription}>
              Contribution of each criterion
              to the overall score.
            </p>

          </div>

        </div>


        <div style={styles.weightsGrid}>

          <WeightItem
            name="Relevance"
            weight="30%"
          />

          <WeightItem
            name="Completeness"
            weight="25%"
          />

          <WeightItem
            name="Clarity"
            weight="20%"
          />

          <WeightItem
            name="Structure"
            weight="15%"
          />

          <WeightItem
            name="Conciseness"
            weight="10%"
          />

        </div>

      </div>

    </div>

  );
}


// ============================================================
// WEIGHT ITEM
// ============================================================

function WeightItem({
  name,
  weight,
}) {

  return (

    <div style={styles.weightItem}>

      <span style={styles.weightName}>
        {name}
      </span>

      <strong style={styles.weightValue}>
        {weight}
      </strong>

    </div>

  );
}


// ============================================================
// STYLES
// ============================================================

const styles = {

  wrapper: {
    width: "100%",
  },


  // ==========================================================
  // INFORMATION
  // ==========================================================

  infoBar: {
    width: "100%",

    display: "flex",

    alignItems: "center",

    justifyContent: "space-between",

    gap: "16px",

    marginBottom: "14px",

    padding: "14px 16px",

    boxSizing: "border-box",

    border: "1px solid #e2e2e2",

    borderRadius: "12px",

    background: "#ffffff",
  },


  infoTitle: {
    color: "#333333",

    fontSize: "12px",
  },


  infoText: {
    margin: "3px 0 0",

    color: "#888888",

    fontSize: "10px",

    lineHeight: 1.5,
  },


  scaleBadge: {
    flexShrink: 0,

    padding: "6px 9px",

    borderRadius: "7px",

    background: "#f1f1f1",

    color: "#666666",

    fontSize: "9px",

    fontWeight: "700",
  },


  // ==========================================================
  // TABLE
  // ==========================================================

  tableCard: {
    width: "100%",

    overflow: "hidden",

    marginBottom: "14px",

    border: "1px solid #e2e2e2",

    borderRadius: "14px",

    background: "#ffffff",
  },


  tableScroll: {
    width: "100%",

    overflowX: "auto",

    WebkitOverflowScrolling:
      "touch",
  },


  table: {
    width: "100%",

    minWidth: "650px",

    borderCollapse: "collapse",

    fontSize: "12px",
  },


  firstHeader: {
    width: "240px",

    padding: "13px 15px",

    borderBottom:
      "1px solid #e8e8e8",

    background: "#fafafa",

    color: "#777777",

    textAlign: "left",

    fontSize: "10px",

    fontWeight: "700",

    letterSpacing: "0.05em",

    textTransform: "uppercase",
  },


  header: {
    padding: "13px 15px",

    borderBottom:
      "1px solid #e8e8e8",

    background: "#fafafa",

    color: "#555555",

    textAlign: "center",

    fontSize: "11px",

    fontWeight: "700",
  },


  criterionCell: {
    padding: "13px 15px",

    borderBottom:
      "1px solid #eeeeee",

    color: "#333333",

    verticalAlign: "middle",
  },


  criterionName: {
    display: "block",

    fontSize: "11px",
  },


  criterionDescription: {
    display: "block",

    maxWidth: "230px",

    marginTop: "3px",

    color: "#999999",

    fontSize: "9px",

    fontWeight: "400",

    lineHeight: 1.4,
  },


  scoreCell: {
    padding: "13px 15px",

    borderBottom:
      "1px solid #eeeeee",

    textAlign: "center",

    verticalAlign: "middle",
  },


  scoreBadge: {
    display: "inline-flex",

    minWidth: "45px",

    alignItems: "center",

    justifyContent: "center",

    padding: "5px 8px",

    borderRadius: "7px",

    background: "#f3f3f3",

    color: "#555555",

    fontWeight: "700",
  },


  bestScoreBadge: {
    display: "inline-flex",

    minWidth: "45px",

    alignItems: "center",

    justifyContent: "center",

    gap: "4px",

    padding: "5px 8px",

    borderRadius: "7px",

    background: "#eef8f5",

    color: "#0b8064",

    fontWeight: "800",
  },


  bestIndicator: {
    fontSize: "8px",
  },


  missingScore: {
    color: "#aaaaaa",

    fontWeight: "600",
  },


  overallCriterionCell: {
    padding: "14px 15px",

    background: "#fafafa",

    color: "#202123",

    verticalAlign: "middle",
  },


  overallScoreCell: {
    padding: "14px 15px",

    background: "#fafafa",

    textAlign: "center",
  },


  overallScore: {
    color: "#0b8064",

    fontSize: "14px",
  },


  // ==========================================================
  // MODEL SUMMARY
  // ==========================================================

  modelGrid: {
    display: "grid",

    gridTemplateColumns:
      "repeat(auto-fit, minmax(200px, 1fr))",

    gap: "12px",

    marginBottom: "14px",
  },


  modelSummaryCard: {
    minWidth: 0,

    padding: "15px",

    boxSizing: "border-box",

    border: "1px solid #e2e2e2",

    borderRadius: "12px",

    background: "#ffffff",
  },


  modelSummaryHeader: {
    display: "flex",

    alignItems: "flex-start",

    justifyContent: "space-between",

    gap: "10px",

    marginBottom: "12px",
  },


  modelRank: {
    marginBottom: "3px",

    color: "#999999",

    fontSize: "8px",

    fontWeight: "700",

    letterSpacing: "0.06em",
  },


  modelSummaryName: {
    display: "block",

    maxWidth: "150px",

    overflow: "hidden",

    color: "#333333",

    fontSize: "12px",

    textOverflow: "ellipsis",

    whiteSpace: "nowrap",
  },


  overallBadge: {
    flexShrink: 0,

    padding: "5px 7px",

    borderRadius: "7px",

    background: "#eef8f5",

    color: "#0b8064",

    fontSize: "12px",

    fontWeight: "800",
  },


  overallProgress: {
    width: "100%",

    height: "7px",

    overflow: "hidden",

    borderRadius: "999px",

    background: "#eeeeee",
  },


  overallProgressFill: {
    height: "100%",

    borderRadius: "999px",

    background: "#10a37f",

    transition: "width 0.4s ease",
  },


  modelScoreLabel: {
    marginTop: "7px",

    color: "#777777",

    fontSize: "9px",

    fontWeight: "600",
  },


  // ==========================================================
  // CRITERIA CARDS
  // ==========================================================

  criteriaList: {
    display: "grid",

    gridTemplateColumns:
      "repeat(auto-fit, minmax(320px, 1fr))",

    gap: "14px",

    marginBottom: "14px",
  },


  criteriaCard: {
    minWidth: 0,

    padding: "18px",

    boxSizing: "border-box",

    border: "1px solid #e2e2e2",

    borderRadius: "14px",

    background: "#ffffff",
  },


  criteriaHeader: {
    display: "flex",

    alignItems: "flex-start",

    justifyContent: "space-between",

    gap: "10px",

    marginBottom: "16px",
  },


  criteriaTitle: {
    margin: "0 0 3px",

    color: "#202123",

    fontSize: "15px",

    fontWeight: "700",
  },


  criteriaSubtitle: {
    margin: 0,

    color: "#888888",

    fontSize: "10px",

    lineHeight: 1.5,
  },


  criteriaScale: {
    flexShrink: 0,

    color: "#999999",

    fontSize: "9px",

    fontWeight: "700",
  },


  bars: {
    display: "flex",

    flexDirection: "column",

    gap: "14px",
  },


  barRow: {
    width: "100%",
  },


  barHeader: {
    display: "flex",

    alignItems: "center",

    justifyContent: "space-between",

    gap: "10px",

    marginBottom: "6px",
  },


  modelNameWrapper: {
    minWidth: 0,

    display: "flex",

    alignItems: "center",

    gap: "7px",
  },


  modelName: {
    minWidth: 0,

    overflow: "hidden",

    color: "#444444",

    fontSize: "11px",

    fontWeight: "600",

    textOverflow: "ellipsis",

    whiteSpace: "nowrap",
  },


  bestLabel: {
    flexShrink: 0,

    padding: "2px 5px",

    borderRadius: "4px",

    background: "#eef8f5",

    color: "#0b8064",

    fontSize: "7px",

    fontWeight: "800",

    letterSpacing: "0.04em",
  },


  scoreValue: {
    flexShrink: 0,

    color: "#555555",

    fontSize: "11px",
  },


  bestScoreValue: {
    flexShrink: 0,

    color: "#0b8064",

    fontSize: "11px",
  },


  track: {
    width: "100%",

    height: "8px",

    overflow: "hidden",

    borderRadius: "999px",

    background: "#eeeeee",
  },


  fill: {
    height: "100%",

    borderRadius: "999px",

    background: "#10a37f",

    transition: "width 0.4s ease",
  },


  // ==========================================================
  // WEIGHTS
  // ==========================================================

  weightsCard: {
    width: "100%",

    padding: "18px",

    boxSizing: "border-box",

    border: "1px solid #e2e2e2",

    borderRadius: "14px",

    background: "#ffffff",
  },


  weightsHeader: {
    marginBottom: "13px",
  },


  weightsTitle: {
    margin: "0 0 3px",

    color: "#202123",

    fontSize: "14px",
  },


  weightsDescription: {
    margin: 0,

    color: "#888888",

    fontSize: "10px",
  },


  weightsGrid: {
    display: "grid",

    gridTemplateColumns:
      "repeat(auto-fit, minmax(130px, 1fr))",

    gap: "8px",
  },


  weightItem: {
    display: "flex",

    alignItems: "center",

    justifyContent: "space-between",

    gap: "8px",

    padding: "10px",

    borderRadius: "8px",

    background: "#f7f7f8",
  },


  weightName: {
    color: "#666666",

    fontSize: "10px",

    fontWeight: "600",
  },


  weightValue: {
    color: "#333333",

    fontSize: "11px",
  },


  // ==========================================================
  // EMPTY STATE
  // ==========================================================

  emptyCard: {
    width: "100%",

    padding: "30px 20px",

    boxSizing: "border-box",

    border: "1px solid #e2e2e2",

    borderRadius: "14px",

    background: "#ffffff",

    color: "#555555",

    textAlign: "center",
  },


  emptyIcon: {
    marginBottom: "8px",

    fontSize: "28px",
  },


  emptyText: {
    maxWidth: "500px",

    margin: "6px auto 0",

    color: "#888888",

    fontSize: "11px",

    lineHeight: 1.6,
  },

};


export default EvaluationCriteriaChart;