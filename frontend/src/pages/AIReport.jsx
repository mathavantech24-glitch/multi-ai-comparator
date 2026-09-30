import { useState } from "react";



import {



  useLocation,



  useNavigate,



} from "react-router-dom";







import "../App.css";











// ============================================================



// LOCAL STORAGE



// ============================================================







function loadSavedReport() {







  try {







    const saved =



      localStorage.getItem(



        "latest_ai_report"



      );











    if (!saved) {



      return null;



    }











    return JSON.parse(



      saved



    );







  } catch (error) {







    console.error(



      "Unable to load saved AI report:",



      error



    );











    return null;







  }







}











// ============================================================



// HELPERS



// ============================================================







function getScore(item) {







  const value =



    item?.final_score ??



    item?.overall_score ??



    item?.score ??



    item?.evaluation?.overall_score ??



    0;











  const number =



    Number(value);











  return Number.isFinite(number)



    ? number



    : 0;







}











function getResponseTime(item) {







  const value =



    item?.response_time ??



    item?.time ??



    item?.latency ??



    0;











  const number =



    Number(value);











  return Number.isFinite(number)



    ? number



    : 0;







}











function getModelName(item) {







  return (



    item?.model ||



    item?.model_name ||



    item?.name ||



    "AI Model"



  );







}











// ============================================================



// NORMALIZE SCORE



// ============================================================







function getScorePercentage(score) {







  const numericScore =



    Number(score);











  if (



    !Number.isFinite(



      numericScore



    )



  ) {



    return 0;



  }











  /*



   * Current evaluation normally uses



   * a 0–10 score.



   *



   * This also tolerates a future



   * 0–100 backend score.



   */







  if (numericScore <= 10) {







    return Math.max(



      0,



      Math.min(



        100,



        numericScore * 10



      )



    );







  }











  return Math.max(



    0,



    Math.min(



      100,



      numericScore



    )



  );







}













// ============================================================

// MULTI-GRAPH REPORT ENGINE

// ============================================================



const GRAPH_TYPES = [

  ["bar", "Bar Chart"],

  ["horizontal", "Horizontal Bar"],

  ["pie", "Pie Chart"],

  ["donut", "Donut Chart"],

  ["line", "Line Chart"],

  ["area", "Area Chart"],

  ["time", "Time Series"],

  ["radar", "Radar Chart"],

  ["scatter", "Scatter Plot"],

  ["stacked", "Stacked Bar"],

];



const GRAPH_COLORS = [

  "#10a37f", "#2563eb", "#7c3aed", "#f59e0b", "#ef4444",

  "#0891b2", "#db2777", "#65a30d", "#4f46e5", "#ea580c",

];



function ReportGraph({ data, type, metric }) {

  const W = 900, H = 360, L = 70, R = 30, T = 30, B = 70;

  const cw = W - L - R, ch = H - T - B;

  const values = data.map((x) => metric === "time" ? getResponseTime(x) : getScore(x));

  const max = Math.max(...values, 1);

  const names = data.map(getModelName);



  if (!data.length) return <div style={styles.noData}>No graph data available.</div>;



  if (type === "pie" || type === "donut") {

    const total = values.reduce((a, b) => a + Math.max(0, b), 0) || 1;

    let used = 0;

    const cx = 450, cy = 160, r = 118, inner = type === "donut" ? 62 : 0;

    const pt = (angle, radius) => {

      const a = (angle - 90) * Math.PI / 180;

      return [cx + Math.cos(a) * radius, cy + Math.sin(a) * radius];

    };



    return (

      <div style={styles.graphScroll}>

        <svg viewBox={`0 0 ${W} ${H}`} style={styles.graphSvg}>

          {values.map((v, i) => {

            const f = Math.max(0, v) / total;

            const a1 = used * 360, a2 = (used + f) * 360;

            used += f;

            if (f >= .9999) return (

              <g key={i}>

                <circle cx={cx} cy={cy} r={r} fill={GRAPH_COLORS[i % GRAPH_COLORS.length]} />

                {inner > 0 && <circle cx={cx} cy={cy} r={inner} fill="#fff" />}

              </g>

            );

            const [x1,y1]=pt(a1,r), [x2,y2]=pt(a2,r);

            const large = a2-a1 > 180 ? 1 : 0;

            let d = `M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${large} 1 ${x2} ${y2} Z`;

            if (inner) {

              const [ix1,iy1]=pt(a1,inner), [ix2,iy2]=pt(a2,inner);

              d=`M ${x1} ${y1} A ${r} ${r} 0 ${large} 1 ${x2} ${y2} L ${ix2} ${iy2} A ${inner} ${inner} 0 ${large} 0 ${ix1} ${iy1} Z`;

            }

            return <path key={i} d={d} fill={GRAPH_COLORS[i % GRAPH_COLORS.length]} />;

          })}

          {data.map((x,i)=>(

            <g key={`lg${i}`} transform={`translate(${25+(i%4)*215},${305+Math.floor(i/4)*20})`}>

              <rect width="10" height="10" rx="2" fill={GRAPH_COLORS[i%GRAPH_COLORS.length]} />

              <text x="16" y="10" fontSize="11" fill="#555">{getModelName(x).slice(0,22)}</text>

            </g>

          ))}

        </svg>

      </div>

    );

  }



  if (type === "horizontal") {

    const rh = ch / Math.max(data.length,1);

    return (

      <div style={styles.graphScroll}>

        <svg viewBox={`0 0 ${W} ${H}`} style={styles.graphSvg}>

          {data.map((x,i)=>{

            const y=T+i*rh+7, bw=(values[i]/max)*(W-300);

            return <g key={i}>

              <text x="10" y={y+17} fontSize="11" fill="#444">{names[i].slice(0,23)}</text>

              <rect x="180" y={y} width={Math.max(2,bw)} height={Math.max(14,rh-14)} rx="6" fill={GRAPH_COLORS[i%GRAPH_COLORS.length]} />

              <text x={190+bw} y={y+17} fontSize="10" fill="#666">{values[i].toFixed(2)}</text>

            </g>;

          })}

        </svg>

      </div>

    );

  }



  if (type === "radar") {

    const cx=450, cy=165, r=120, n=Math.max(data.length,3);

    const ring=(scale)=>Array.from({length:n},(_,i)=>{

      const a=-Math.PI/2+i*Math.PI*2/n;

      return `${cx+Math.cos(a)*r*scale},${cy+Math.sin(a)*r*scale}`;

    }).join(" ");

    const pts=data.map((x,i)=>{

      const a=-Math.PI/2+i*Math.PI*2/n, rr=r*(values[i]/max);

      return [cx+Math.cos(a)*rr,cy+Math.sin(a)*rr];

    });

    return <div style={styles.graphScroll}><svg viewBox={`0 0 ${W} ${H}`} style={styles.graphSvg}>

      {[.25,.5,.75,1].map(q=><polygon key={q} points={ring(q)} fill="none" stroke="#e5e7eb"/>)}

      {Array.from({length:n},(_,i)=>{const a=-Math.PI/2+i*Math.PI*2/n;return <line key={i} x1={cx} y1={cy} x2={cx+Math.cos(a)*r} y2={cy+Math.sin(a)*r} stroke="#e5e7eb"/>})}

      <polygon points={pts.map(p=>p.join(",")).join(" ")} fill="rgba(16,163,127,.18)" stroke="#10a37f" strokeWidth="3"/>

      {pts.map((p,i)=><circle key={i} cx={p[0]} cy={p[1]} r="5" fill="#10a37f"/>)}

    </svg></div>;

  }



  if (type === "scatter") {

    const maxT=Math.max(...data.map(getResponseTime),1), maxS=Math.max(...data.map(getScore),1);

    return <div style={styles.graphScroll}><svg viewBox={`0 0 ${W} ${H}`} style={styles.graphSvg}>

      <line x1={L} y1={T+ch} x2={W-R} y2={T+ch} stroke="#bbb"/><line x1={L} y1={T} x2={L} y2={T+ch} stroke="#bbb"/>

      {data.map((x,i)=>{const px=L+(getResponseTime(x)/maxT)*cw, py=T+ch-(getScore(x)/maxS)*ch;return <g key={i}><circle cx={px} cy={py} r="8" fill={GRAPH_COLORS[i%GRAPH_COLORS.length]}/><text x={px+10} y={py-8} fontSize="10" fill="#555">{names[i].slice(0,15)}</text></g>})}

      <text x={W/2} y={H-12} textAnchor="middle" fontSize="11" fill="#777">Response Time →</text>

    </svg></div>;

  }



  if (type === "stacked") {

    const step=cw/data.length, combined=Math.max(...data.map(x=>getScore(x)+getResponseTime(x)),1);

    return <div style={styles.graphScroll}><svg viewBox={`0 0 ${W} ${H}`} style={styles.graphSvg}>

      {data.map((x,i)=>{const xx=L+i*step+step*.2,w=step*.6,sh=getScore(x)/combined*ch,th=getResponseTime(x)/combined*ch,base=T+ch;return <g key={i}><rect x={xx} y={base-sh} width={w} height={sh} rx="4" fill="#10a37f"/><rect x={xx} y={base-sh-th} width={w} height={th} rx="4" fill="#2563eb"/><text x={xx+w/2} y={base+18} textAnchor="middle" fontSize="10" fill="#555">{names[i].slice(0,11)}</text></g>})}

      <text x="70" y="18" fontSize="11" fill="#10a37f">■ Score</text><text x="140" y="18" fontSize="11" fill="#2563eb">■ Time</text>

    </svg></div>;

  }



  const step=cw/data.length;

  const pts=values.map((v,i)=>[L+i*step+step/2,T+ch-(v/max)*ch]);

  const line=pts.map(p=>p.join(",")).join(" ");



  return <div style={styles.graphScroll}><svg viewBox={`0 0 ${W} ${H}`} style={styles.graphSvg}>

    {[0,.25,.5,.75,1].map(q=>{const y=T+ch-q*ch;return <g key={q}><line x1={L} y1={y} x2={W-R} y2={y} stroke="#edf0f2"/><text x={L-10} y={y+4} textAnchor="end" fontSize="10" fill="#888">{(max*q).toFixed(1)}</text></g>})}

    {type==="area" && <polygon points={`${pts[0][0]},${T+ch} ${line} ${pts[pts.length-1][0]},${T+ch}`} fill="rgba(16,163,127,.15)"/>}

    {(type==="line"||type==="area"||type==="time") && <polyline points={line} fill="none" stroke="#10a37f" strokeWidth="3" strokeLinejoin="round"/>}

    {type==="bar" && data.map((x,i)=>{const bh=values[i]/max*ch,xx=L+i*step+step*.18;return <rect key={i} x={xx} y={T+ch-bh} width={step*.64} height={bh} rx="7" fill={GRAPH_COLORS[i%GRAPH_COLORS.length]}/>})}

    {(type==="line"||type==="area"||type==="time") && pts.map((p,i)=><g key={i}><circle cx={p[0]} cy={p[1]} r="5" fill={GRAPH_COLORS[i%GRAPH_COLORS.length]}/><text x={p[0]} y={p[1]-10} textAnchor="middle" fontSize="10" fill="#555">{values[i].toFixed(2)}</text></g>)}

    {data.map((x,i)=><text key={i} x={L+i*step+step/2} y={H-38} textAnchor="middle" fontSize="10" fill="#666">{type==="time"?`Run ${i+1}`:names[i].slice(0,12)}</text>)}

  </svg></div>;

}



// ============================================================



// AI REPORT PAGE



// ============================================================







function AIReport() {



  const [graphType, setGraphType] = useState("bar");

  const [graphMetric, setGraphMetric] = useState("score");









  const navigate =



    useNavigate();











  const location =



    useLocation();











  // Router state is preferred.



  // localStorage allows the report to



  // survive refresh / direct navigation.







  const report =



    location.state?.report ||



    loadSavedReport();











  // ==========================================================



  // REPORT DATA



  // ==========================================================







  const responses =



    Array.isArray(



      report?.responses



    )



      ? report.responses



      : [];











  const successfulResponses =



    responses.filter(



      (item) =>



        item &&



        item.response &&



        !item.error



    );











  const ranking =



    Array.isArray(



      report?.ranking



    ) &&



    report.ranking.length > 0



      ? report.ranking



      : [...successfulResponses]



          .sort(



            (a, b) =>



              getScore(b) -



              getScore(a)



          );











  const winner =



    report?.best_response ||



    report?.winner ||



    ranking[0] ||



    null;











  const averageScore =



    ranking.length > 0



      ? (



          ranking.reduce(



            (total, item) =>



              total +



              getScore(item),



            0



          ) /



          ranking.length



        ).toFixed(2)



      : "0.00";











  const fastestResponse =



    successfulResponses.length > 0



      ? [...successfulResponses]



          .sort(



            (a, b) =>



              getResponseTime(a) -



              getResponseTime(b)



          )[0]



      : null;











  const maxResponseTime =



    Math.max(



      ...successfulResponses.map(



        (item) =>



          getResponseTime(item)



      ),



      1



    );











  // ==========================================================



  // EMPTY REPORT



  // ==========================================================







  if (!report) {







    return (







      <div style={styles.page}>







        <header style={styles.topBar}>







          <button



            type="button"



            onClick={() =>



              navigate("/")



            }



            style={styles.backButton}



          >



            ← Back to Workspace



          </button>











          <div>







            <h1 style={styles.pageTitle}>



              AI Report



            </h1>







            <p style={styles.subtitle}>



              Visual AI comparison analytics



            </p>







          </div>







        </header>











        <main style={styles.emptyContainer}>







          <div style={styles.emptyState}>







            <div style={styles.emptyIcon}>



              📊



            </div>











            <h2 style={styles.emptyTitle}>



              No comparison report yet



            </h2>











            <p style={styles.mutedText}>



              Run a Compare All request first.



              Your latest AI comparison will



              automatically appear here.



            </p>











            <button



              type="button"



              onClick={() =>



                navigate("/")



              }



              style={styles.primaryButton}



            >



              Start AI Comparison



            </button>







          </div>







        </main>







      </div>







    );







  }











  // ==========================================================



  // REPORT PAGE



  // ==========================================================







  return (







    <div style={styles.page}>











      {/* ======================================================



          HEADER



      ====================================================== */}







      <header style={styles.topBar}>







        <div style={styles.headerContent}>







          <div>







            <button



              type="button"



              onClick={() =>



                navigate("/")



              }



              style={styles.backButton}



            >



              ← Back to Workspace



            </button>











            <h1 style={styles.pageTitle}>



              AI Comparison Report



            </h1>











            <p style={styles.subtitle}>



              Visual analysis of your



              latest AI model comparison



            </p>







          </div>











          <div style={styles.reportBadge}>







            <span style={styles.liveDot} />







            Latest Report







          </div>







        </div>







      </header>











      {/* ======================================================



          CONTENT



      ====================================================== */}







      <main style={styles.content}>











        {/* ====================================================



            PROMPT



        ==================================================== */}







        {report?.prompt && (







          <section style={styles.section}>







            <div style={styles.sectionLabel}>



              ORIGINAL PROMPT



            </div>











            <div style={styles.promptCard}>







              {report.prompt}







            </div>







          </section>







        )}











        {/* ====================================================



            SUMMARY



        ==================================================== */}







        <section style={styles.summaryGrid}>











          <SummaryCard



            icon="◫"



            title="Models Compared"



            value={



              successfulResponses.length



            }



            description="Successful AI responses"



          />











          <SummaryCard



            icon="🏆"



            title="Winner"



            value={



              winner



                ? getModelName(



                    winner



                  )



                : "—"



            }



            description="Highest ranked response"



          />











          <SummaryCard



            icon="◎"



            title="Average Score"



            value={averageScore}



            description="Across compared models"



          />











          <SummaryCard



            icon="⚡"



            title="Fastest Model"



            value={



              fastestResponse



                ? getModelName(



                    fastestResponse



                  )



                : "—"



            }



            description={



              fastestResponse



                ? `${getResponseTime(



                    fastestResponse



                  ).toFixed(2)} seconds`



                : "No timing data"



            }



          />











        </section>











        {/* ====================================================



            MODEL PERFORMANCE



        ==================================================== */}







        <section style={styles.section}>







          <div style={styles.sectionHeading}>







            <div>







              <h2 style={styles.sectionTitle}>



                Model Performance



              </h2>











              <p style={styles.mutedText}>



                Overall evaluation score



                for each AI response.



              </p>







            </div>







          </div>











          <div style={styles.chartCard}>







            {ranking.length === 0 ? (







              <div style={styles.noData}>



                No model score data available.



              </div>







            ) : (







              ranking.map(



                (item, index) => {







                  const score =



                    getScore(item);











                  const percentage =



                    getScorePercentage(



                      score



                    );











                  return (







                    <div



                      key={



                        `${



                          getModelName(item)



                        }-${index}`



                      }



                      style={styles.barRow}



                    >







                      <div



                        style={



                          styles.barLabelRow



                        }



                      >







                        <div style={styles.modelLabel}>







                          <span



                            style={



                              styles.positionBadge



                            }



                          >



                            {index + 1}



                          </span>











                          <strong>



                            {getModelName(



                              item



                            )}



                          </strong>







                        </div>











                        <strong style={styles.scoreText}>



                          {score.toFixed(2)}



                        </strong>







                      </div>











                      <div style={styles.barTrack}>







                        <div



                          style={{



                            ...styles.barFill,







                            width:



                              `${percentage}%`,



                          }}



                        />







                      </div>







                    </div>







                  );







                }



              )







            )}







          </div>







        </section>











        {/* ====================================================



            WINNER



        ==================================================== */}







        {winner && (







          <section style={styles.section}>







            <div style={styles.sectionLabel}>



              TOP RESULT



            </div>











            <div style={styles.winnerCard}>











              <div style={styles.trophyBox}>



                🏆



              </div>











              <div style={styles.winnerContent}>







                <div style={styles.winnerHeader}>







                  <div>







                    <span style={styles.winnerLabel}>



                      BEST AI RESPONSE



                    </span>











                    <h2 style={styles.winnerName}>



                      {getModelName(



                        winner



                      )}



                    </h2>







                  </div>











                  <div style={styles.winnerScore}>







                    {getScore(



                      winner



                    ).toFixed(2)}







                  </div>







                </div>











                <div style={styles.winnerStats}>











                  <div style={styles.statItem}>







                    <span style={styles.statLabel}>



                      Overall Score



                    </span>







                    <strong>



                      {getScore(



                        winner



                      ).toFixed(2)}



                    </strong>







                  </div>











                  <div style={styles.statItem}>







                    <span style={styles.statLabel}>



                      Response Time



                    </span>







                    <strong>



                      {getResponseTime(



                        winner



                      ).toFixed(2)}



                      s



                    </strong>







                  </div>











                  <div style={styles.statItem}>







                    <span style={styles.statLabel}>



                      Ranking



                    </span>







                    <strong>



                      #1



                    </strong>







                  </div>











                </div>







              </div>







            </div>







          </section>







        )}











        {/* ====================================================



            MODEL RANKING



        ==================================================== */}







        <section style={styles.section}>







          <div style={styles.sectionHeading}>







            <div>







              <h2 style={styles.sectionTitle}>



                Model Ranking



              </h2>











              <p style={styles.mutedText}>



                Models ordered by their



                overall evaluation score.



              </p>







            </div>







          </div>











          <div style={styles.rankingCard}>







            {ranking.length === 0 ? (







              <div style={styles.noData}>



                No ranking data available.



              </div>







            ) : (







              ranking.map(



                (item, index) => (







                  <div



                    key={



                      `rank-${



                        getModelName(item)



                      }-${index}`



                    }



                    style={styles.rankingRow}



                  >







                    <div style={styles.rankLeft}>











                      <span style={styles.rankNumber}>







                        {index === 0



                          ? "🥇"



                          : index === 1



                          ? "🥈"



                          : index === 2



                          ? "🥉"



                          : `#${index + 1}`}







                      </span>











                      <div>







                        <div style={styles.rankModel}>



                          {getModelName(



                            item



                          )}



                        </div>











                        <div style={styles.responseTimeText}>







                          {getResponseTime(



                            item



                          ).toFixed(2)}







                          {" "}seconds







                        </div>







                      </div>







                    </div>











                    <div style={styles.rankRight}>







                      <span style={styles.rankScoreLabel}>



                        SCORE



                      </span>











                      <strong style={styles.rankScore}>



                        {getScore(



                          item



                        ).toFixed(2)}



                      </strong>







                    </div>







                  </div>







                )



              )







            )}







          </div>







        </section>











        {/* ====================================================



            RESPONSE TIME



        ==================================================== */}







        <section style={styles.section}>







          <div style={styles.sectionHeading}>







            <div>







              <h2 style={styles.sectionTitle}>



                Response Time



              </h2>











              <p style={styles.mutedText}>



                Lower values indicate



                faster AI responses.



              </p>







            </div>







          </div>











          <div style={styles.chartCard}>







            {successfulResponses.length === 0 ? (







              <div style={styles.noData}>



                No response-time data available.



              </div>







            ) : (







              successfulResponses.map(



                (item, index) => {







                  const time =



                    getResponseTime(



                      item



                    );











                  const width =



                    Math.max(



                      2,



                      (



                        time /



                        maxResponseTime



                      ) *



                        100



                    );











                  return (







                    <div



                      key={



                        `time-${



                          getModelName(item)



                        }-${index}`



                      }



                      style={styles.barRow}



                    >







                      <div style={styles.barLabelRow}>







                        <strong>



                          {getModelName(



                            item



                          )}



                        </strong>











                        <span style={styles.timeValue}>



                          {time.toFixed(2)}s



                        </span>







                      </div>











                      <div style={styles.timeTrack}>







                        <div



                          style={{



                            ...styles.timeFill,







                            width:



                              `${width}%`,



                          }}



                        />







                      </div>







                    </div>







                  );







                }



              )







            )}







          </div>







        </section>











        {/* ====================================================



            REPORT INFORMATION



        ==================================================== */}







        <section style={styles.reportInfo}>







          <div>







            <strong>



              Multi AI Response Comparator



            </strong>











            <p style={styles.reportInfoText}>



              This report visualizes the



              evaluation data returned by



              your comparison system.



            </p>







          </div>











          <button



            type="button"



            onClick={() =>



              navigate("/")



            }



            style={styles.secondaryButton}



          >



            View Responses



          </button>







        </section>











      </main>







    </div>







  );







}











// ============================================================



// SUMMARY CARD



// ============================================================







function SummaryCard({



  icon,



  title,



  value,



  description,



}) {







  return (







    <div style={styles.summaryCard}>







      <div style={styles.summaryIcon}>



        {icon}



      </div>











      <div style={styles.summaryContent}>







        <div style={styles.summaryLabel}>



          {title}



        </div>











        <div style={styles.summaryValue}>



          {value}



        </div>











        <div style={styles.summaryDescription}>



          {description}



        </div>







      </div>







    </div>







  );







}











// ============================================================



// STYLES



// ============================================================







const styles = {







  page: {

    width:

      "100%",



    height:

      "100vh",



    minHeight:

      0,



    overflowX:

      "hidden",



    overflowY:

      "auto",



    WebkitOverflowScrolling:

      "touch",



    boxSizing:

      "border-box",



    background:

      "#f7f7f8",



    color:

      "#202123",



    fontFamily:

      'Inter, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',

  },





  topBar: {

    position:

      "sticky",



    top:

      0,



    zIndex:

      100,



    width:

      "100%",



    padding:

      "20px 30px",



    boxSizing:

      "border-box",



    borderBottom:

      "1px solid #e5e5e5",



    background:

      "rgba(255, 255, 255, 0.96)",



    backdropFilter:

      "blur(10px)",



    WebkitBackdropFilter:

      "blur(10px)",

  },





  headerContent: {



    width:



      "min(1120px, 100%)",







    margin:



      "0 auto",







    display:



      "flex",







    alignItems:



      "center",







    justifyContent:



      "space-between",







    gap:



      "20px",



  },











  backButton: {



    marginBottom:



      "10px",







    padding:



      0,







    border:



      "none",







    background:



      "transparent",







    color:



      "#666666",







    fontFamily:



      "inherit",







    fontSize:



      "13px",







    cursor:



      "pointer",



  },











  pageTitle: {



    margin:



      0,







    fontSize:



      "25px",







    fontWeight:



      "700",







    letterSpacing:



      "-0.02em",



  },











  subtitle: {



    margin:



      "5px 0 0",







    color:



      "#777777",







    fontSize:



      "13px",



  },











  reportBadge: {



    display:



      "inline-flex",







    alignItems:



      "center",







    gap:



      "7px",







    padding:



      "7px 11px",







    border:



      "1px solid #dddddd",







    borderRadius:



      "999px",







    background:



      "#ffffff",







    color:



      "#555555",







    fontSize:



      "11px",







    fontWeight:



      "600",



  },











  liveDot: {



    width:



      "7px",







    height:



      "7px",







    borderRadius:



      "50%",







    background:



      "#10a37f",



  },











  content: {

    width:

      "min(1120px, 94%)",



    margin:

      "0 auto",



    padding:

      "30px 0 90px",



    boxSizing:

      "border-box",

  },





  section: {



    marginBottom:



      "32px",



  },











  sectionHeading: {



    display:



      "flex",







    alignItems:



      "center",







    justifyContent:



      "space-between",







    marginBottom:



      "12px",



  },











  sectionTitle: {



    margin:



      "0 0 4px",







    fontSize:



      "18px",







    fontWeight:



      "700",



  },











  sectionLabel: {



    marginBottom:



      "8px",







    color:



      "#777777",







    fontSize:



      "10px",







    fontWeight:



      "800",







    letterSpacing:



      "0.09em",



  },











  mutedText: {



    margin:



      0,







    color:



      "#777777",







    fontSize:



      "13px",







    lineHeight:



      1.6,



  },











  promptCard: {



    padding:



      "17px 19px",







    border:



      "1px solid #e2e2e2",







    borderRadius:



      "13px",







    background:



      "#ffffff",







    fontSize:



      "14px",







    lineHeight:



      1.65,







    whiteSpace:



      "pre-wrap",







    overflowWrap:



      "anywhere",



  },











  summaryGrid: {



    display:



      "grid",







    gridTemplateColumns:



      "repeat(auto-fit, minmax(210px, 1fr))",







    gap:



      "14px",







    marginBottom:



      "34px",



  },











  summaryCard: {



    display:



      "flex",







    alignItems:



      "center",







    gap:



      "14px",







    minWidth:



      0,







    padding:



      "18px",







    border:



      "1px solid #e2e2e2",







    borderRadius:



      "14px",







    background:



      "#ffffff",



  },











  summaryIcon: {



    width:



      "44px",







    height:



      "44px",







    flexShrink:



      0,







    display:



      "flex",







    alignItems:



      "center",







    justifyContent:



      "center",







    borderRadius:



      "11px",







    background:



      "#f2f2f2",







    fontSize:



      "19px",



  },











  summaryContent: {



    minWidth:



      0,



  },











  summaryLabel: {



    marginBottom:



      "3px",







    color:



      "#777777",







    fontSize:



      "11px",



  },











  summaryValue: {



    overflow:



      "hidden",







    textOverflow:



      "ellipsis",







    whiteSpace:



      "nowrap",







    fontSize:



      "19px",







    fontWeight:



      "700",



  },











  summaryDescription: {



    marginTop:



      "3px",







    color:



      "#999999",







    fontSize:



      "10px",



  },











  chartCard: {



    padding:



      "21px",







    border:



      "1px solid #e2e2e2",







    borderRadius:



      "14px",







    background:



      "#ffffff",



  },











  barRow: {



    marginBottom:



      "19px",



  },











  barLabelRow: {



    display:



      "flex",







    alignItems:



      "center",







    justifyContent:



      "space-between",







    gap:



      "12px",







    marginBottom:



      "8px",







    fontSize:



      "13px",



  },











  modelLabel: {



    display:



      "flex",







    alignItems:



      "center",







    gap:



      "9px",







    minWidth:



      0,



  },











  positionBadge: {



    width:



      "23px",







    height:



      "23px",







    flexShrink:



      0,







    display:



      "inline-flex",







    alignItems:



      "center",







    justifyContent:



      "center",







    borderRadius:



      "7px",







    background:



      "#f1f1f1",







    color:



      "#666666",







    fontSize:



      "10px",







    fontWeight:



      "700",



  },











  scoreText: {



    fontSize:



      "13px",



  },











  barTrack: {



    height:



      "10px",







    overflow:



      "hidden",







    borderRadius:



      "999px",







    background:



      "#eeeeee",



  },











  barFill: {



    height:



      "100%",







    borderRadius:



      "999px",







    background:



      "#10a37f",







    transition:



      "width 0.4s ease",



  },











  winnerCard: {



    display:



      "flex",







    alignItems:



      "center",







    gap:



      "20px",







    padding:



      "23px",







    border:



      "1px solid #cfe7df",







    borderRadius:



      "15px",







    background:



      "#ffffff",



  },











  trophyBox: {



    width:



      "66px",







    height:



      "66px",







    flexShrink:



      0,







    display:



      "flex",







    alignItems:



      "center",







    justifyContent:



      "center",







    borderRadius:



      "15px",







    background:



      "#eef8f5",







    fontSize:



      "32px",



  },











  winnerContent: {



    flex:



      1,







    minWidth:



      0,



  },











  winnerHeader: {



    display:



      "flex",







    alignItems:



      "flex-start",







    justifyContent:



      "space-between",







    gap:



      "20px",



  },











  winnerLabel: {



    color:



      "#10a37f",







    fontSize:



      "9px",







    fontWeight:



      "800",







    letterSpacing:



      "0.09em",



  },











  winnerName: {



    margin:



      "4px 0 14px",







    fontSize:



      "21px",



  },











  winnerScore: {



    padding:



      "7px 11px",







    borderRadius:



      "9px",







    background:



      "#eef8f5",







    color:



      "#0b8064",







    fontSize:



      "19px",







    fontWeight:



      "800",



  },











  winnerStats: {



    display:



      "flex",







    flexWrap:



      "wrap",







    gap:



      "32px",



  },











  statItem: {



    minWidth:



      "100px",



  },











  statLabel: {



    display:



      "block",







    marginBottom:



      "4px",







    color:



      "#888888",







    fontSize:



      "10px",



  },











  rankingCard: {



    overflow:



      "hidden",







    border:



      "1px solid #e2e2e2",







    borderRadius:



      "14px",







    background:



      "#ffffff",



  },











  rankingRow: {



    display:



      "flex",







    alignItems:



      "center",







    justifyContent:



      "space-between",







    gap:



      "20px",







    padding:



      "15px 18px",







    borderBottom:



      "1px solid #eeeeee",



  },











  rankLeft: {



    display:



      "flex",







    alignItems:



      "center",







    gap:



      "12px",







    minWidth:



      0,



  },











  rankNumber: {



    minWidth:



      "32px",







    fontSize:



      "18px",



  },











  rankModel: {



    fontSize:



      "13px",







    fontWeight:



      "650",



  },











  responseTimeText: {



    marginTop:



      "3px",







    color:



      "#888888",







    fontSize:



      "10px",



  },











  rankRight: {



    textAlign:



      "right",



  },











  rankScoreLabel: {



    display:



      "block",







    marginBottom:



      "2px",







    color:



      "#999999",







    fontSize:



      "8px",







    fontWeight:



      "700",







    letterSpacing:



      "0.07em",



  },











  rankScore: {



    fontSize:



      "17px",



  },











  timeValue: {



    fontWeight:



      "600",



  },











  timeTrack: {



    height:



      "9px",







    overflow:



      "hidden",







    borderRadius:



      "999px",







    background:



      "#eeeeee",



  },











  timeFill: {



    height:



      "100%",







    borderRadius:



      "999px",







    background:



      "#777777",







    transition:



      "width 0.4s ease",



  },











  noData: {



    padding:



      "25px",







    color:



      "#888888",







    textAlign:



      "center",







    fontSize:



      "13px",



  },











  reportInfo: {



    display:



      "flex",







    alignItems:



      "center",







    justifyContent:



      "space-between",







    gap:



      "20px",







    marginTop:



      "10px",







    padding:



      "18px",







    border:



      "1px solid #e2e2e2",







    borderRadius:



      "13px",







    background:



      "#ffffff",



  },











  reportInfoText: {



    margin:



      "4px 0 0",







    color:



      "#888888",







    fontSize:



      "11px",



  },











  secondaryButton: {



    flexShrink:



      0,







    padding:



      "9px 13px",







    border:



      "1px solid #dddddd",







    borderRadius:



      "8px",







    background:



      "#ffffff",







    color:



      "#333333",







    fontFamily:



      "inherit",







    fontSize:



      "12px",







    fontWeight:



      "600",







    cursor:



      "pointer",



  },











  emptyContainer: {



    display:



      "flex",







    justifyContent:



      "center",







    padding:



      "80px 20px",



  },











  emptyState: {



    width:



      "min(480px, 100%)",







    padding:



      "38px",







    border:



      "1px solid #e2e2e2",







    borderRadius:



      "16px",







    background:



      "#ffffff",







    textAlign:



      "center",



  },











  emptyIcon: {



    marginBottom:



      "12px",







    fontSize:



      "40px",



  },











  emptyTitle: {



    margin:



      "0 0 9px",







    fontSize:



      "20px",



  },











  primaryButton: {



    marginTop:



      "18px",







    padding:



      "10px 16px",







    border:



      "none",







    borderRadius:



      "8px",







    background:



      "#10a37f",







    color:



      "#ffffff",







    fontFamily:



      "inherit",







    fontSize:



      "12px",







    fontWeight:



      "650",







    cursor:



      "pointer",



  },









  visualBuilder: {

    width: "100%",

    padding: "18px",

    boxSizing: "border-box",

    border: "1px solid #e2e2e2",

    borderRadius: "16px",

    background: "#ffffff",

  },



  graphControls: {

    display: "flex",

    flexWrap: "wrap",

    alignItems: "flex-end",

    gap: "14px",

    marginBottom: "18px",

  },



  graphControl: {

    minWidth: "190px",

    flex: "1 1 190px",

  },



  graphLabel: {

    display: "block",

    marginBottom: "7px",

    color: "#666666",

    fontSize: "11px",

    fontWeight: "700",

  },



  graphSelect: {

    width: "100%",

    padding: "10px 12px",

    border: "1px solid #dcdcdc",

    borderRadius: "9px",

    background: "#ffffff",

    color: "#202123",

    fontFamily: "inherit",

    fontSize: "12px",

  },



  graphBadge: {

    padding: "9px 12px",

    border: "1px solid #cfe7df",

    borderRadius: "999px",

    background: "#eef8f5",

    color: "#0b8064",

    fontSize: "11px",

    fontWeight: "700",

  },



  graphCard: {

    width: "100%",

    padding: "16px",

    boxSizing: "border-box",

    border: "1px solid #ececec",

    borderRadius: "13px",

    background: "#fcfcfc",

  },



  graphTitle: {

    marginBottom: "8px",

    color: "#333333",

    fontSize: "13px",

    fontWeight: "700",

  },



  graphScroll: {

    width: "100%",

    overflowX: "auto",

  },



  graphSvg: {

    display: "block",

    width: "100%",

    minWidth: "620px",

    height: "auto",

  },



  graphQuickGrid: {

    display: "grid",

    gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))",

    gap: "9px",

    marginTop: "13px",

  },



  graphQuickButton: {

    padding: "9px 10px",

    border: "1px solid #dedede",

    borderRadius: "8px",

    background: "#ffffff",

    color: "#555555",

    fontFamily: "inherit",

    fontSize: "11px",

    fontWeight: "600",

    cursor: "pointer",

  },



  graphQuickButtonActive: {

    border: "1px solid #10a37f",

    background: "#eef8f5",

    color: "#0b8064",

  },



};











export default AIReport

        {/* ====================================================

            INTERACTIVE VISUAL ANALYTICS

        ==================================================== */}



        <section style={styles.section}>

          <div style={styles.sectionHeading}>

            <div>

              <h2 style={styles.sectionTitle}>Interactive Visual Analytics</h2>

              <p style={styles.mutedText}>

                Manually switch between multiple graph types for the current AI comparison report.

              </p>

            </div>

          </div>



          <div style={styles.visualBuilder}>

            <div style={styles.graphControls}>

              <div style={styles.graphControl}>

                <label style={styles.graphLabel}>Graph Type</label>

                <select value={graphType} onChange={(e) => setGraphType(e.target.value)} style={styles.graphSelect}>

                  {GRAPH_TYPES.map(([id, label]) => <option key={id} value={id}>{label}</option>)}

                </select>

              </div>



              <div style={styles.graphControl}>

                <label style={styles.graphLabel}>Data Metric</label>

                <select

                  value={graphMetric}

                  onChange={(e) => setGraphMetric(e.target.value)}

                  style={styles.graphSelect}

                  disabled={graphType === "scatter" || graphType === "stacked"}

                >

                  <option value="score">Overall Score</option>

                  <option value="time">Response Time</option>

                </select>

              </div>



              <div style={styles.graphBadge}>

                {GRAPH_TYPES.find(([id]) => id === graphType)?.[1]}

              </div>

            </div>



            <div style={styles.graphCard}>

              <div style={styles.graphTitle}>

                {graphType === "scatter"

                  ? "Overall Score vs Response Time"

                  : graphType === "stacked"

                  ? "Score and Response Time"

                  : graphMetric === "time"

                  ? "Response Time Analysis"

                  : "Model Score Analysis"}

              </div>



              <ReportGraph

                data={ranking.length ? ranking : successfulResponses}

                type={graphType}

                metric={graphMetric}

              />

            </div>



            <div style={styles.graphQuickGrid}>

              {["bar", "pie", "line", "area", "radar", "scatter"].map((id) => (

                <button

                  key={id}

                  type="button"

                  onClick={() => setGraphType(id)}

                  style={{

                    ...styles.graphQuickButton,

                    ...(graphType === id ? styles.graphQuickButtonActive : {}),

                  }}

                >

                  {GRAPH_TYPES.find(([type]) => type === id)?.[1]}

                </button>

              ))}

            </div>

          </div>

        </section>





;