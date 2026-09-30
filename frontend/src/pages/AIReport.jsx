import { useState } from "react";

import {

  useLocation,

  useNavigate,

} from "react-router-dom";



import EvaluationCriteriaChart

  from "../components/EvaluationCriteriaChart";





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



    return JSON.parse(saved);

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





function getScorePercentage(score) {

  const number =

    Number(score);



  if (!Number.isFinite(number)) {

    return 0;

  }



  if (number <= 10) {

    return Math.max(

      0,

      Math.min(

        100,

        number * 10

      )

    );

  }



  return Math.max(

    0,

    Math.min(

      100,

      number

    )

  );

}





// ============================================================

// AI REPORT

// ============================================================



function AIReport() {

  const navigate =

    useNavigate();



  const location =

    useLocation();



  const [visualChart, setVisualChart] = useState("bar");





  // Router state first.

  // localStorage fallback allows refresh.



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

  // NO REPORT

  // ==========================================================



  if (!report) {

    return (

      <div style={styles.page}>



        <header style={styles.topBar}>

          <div style={styles.headerContent}>



            <div>

              <button

                type="button"

                onClick={() =>

                  navigate("/")

                }

                style={

                  styles.backButton

                }

              >

                ← Back to Workspace

              </button>



              <h1 style={styles.pageTitle}>

                AI Report

              </h1>



              <p style={styles.subtitle}>

                Visual AI comparison

                analytics

              </p>

            </div>



          </div>

        </header>





        <main

          style={

            styles.emptyContainer

          }

        >



          <div

            style={

              styles.emptyState

            }

          >



            <div

              style={

                styles.emptyIcon

              }

            >

              📊

            </div>



            <h2

              style={

                styles.emptyTitle

              }

            >

              No comparison report yet

            </h2>



            <p

              style={

                styles.mutedText

              }

            >

              Run a Compare All request

              first. Your latest AI

              comparison will automatically

              appear here.

            </p>



            <button

              type="button"

              onClick={() =>

                navigate("/")

              }

              style={

                styles.primaryButton

              }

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



        <div

          style={

            styles.headerContent

          }

        >



          <div>



            <button

              type="button"

              onClick={() =>

                navigate("/")

              }

              style={

                styles.backButton

              }

            >

              ← Back to Workspace

            </button>





            <h1

              style={

                styles.pageTitle

              }

            >

              AI Comparison Report

            </h1>





            <p

              style={

                styles.subtitle

              }

            >

              Visual analysis of your

              latest AI model comparison

            </p>



          </div>





          <div

            style={

              styles.reportBadge

            }

          >



            <span

              style={

                styles.liveDot

              }

            />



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



          <section

            style={

              styles.section

            }

          >



            <div

              style={

                styles.sectionLabel

              }

            >

              ORIGINAL PROMPT

            </div>





            <div

              style={

                styles.promptCard

              }

            >

              {report.prompt}

            </div>



          </section>



        )}





        {/* ====================================================

            SUMMARY

        ==================================================== */}



        <section

          style={

            styles.summaryGrid

          }

        >



          <SummaryCard

            icon="◫"

            title="Models Compared"

            value={

              successfulResponses.length

            }

            description={

              "Successful AI responses"

            }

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

            description={

              "Highest ranked response"

            }

          />





          <SummaryCard

            icon="◎"

            title="Average Score"

            value={

              averageScore

            }

            description={

              "Across compared models"

            }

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



        <section

          style={

            styles.section

          }

        >



          <div

            style={

              styles.sectionHeading

            }

          >



            <div>



              <h2

                style={

                  styles.sectionTitle

                }

              >

                Model Performance

              </h2>





              <p

                style={

                  styles.mutedText

                }

              >

                Overall evaluation score

                for each AI response.

              </p>



            </div>



          </div>





          <div

            style={

              styles.chartCard

            }

          >



            {ranking.length === 0 ? (



              <div

                style={

                  styles.noData

                }

              >

                No model score data

                available.

              </div>



            ) : (



              ranking.map(

                (

                  item,

                  index

                ) => {



                  const score =

                    getScore(item);



                  const percentage =

                    getScorePercentage(

                      score

                    );





                  return (



                    <div

                      key={

                        `${getModelName(

                          item

                        )}-${index}`

                      }

                      style={

                        styles.barRow

                      }

                    >



                      <div

                        style={

                          styles.barLabelRow

                        }

                      >



                        <div

                          style={

                            styles.modelLabel

                          }

                        >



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





                        <strong

                          style={

                            styles.scoreText

                          }

                        >

                          {score.toFixed(

                            2

                          )}

                        </strong>



                      </div>





                      <div

                        style={

                          styles.barTrack

                        }

                      >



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

            VISUAL ANALYTICS

        ==================================================== */}

        <section style={styles.section}>

          <div style={styles.sectionHeading}>
            <div>
              <h2 style={styles.sectionTitle}>Visual Analytics</h2>
              <p style={styles.mutedText}>
                Manually switch between multiple visual graphs using the current
                AI model comparison scores and response-time data.
              </p>
            </div>
          </div>

          <div style={styles.visualToolbar}>
            {[
              ["bar", "Bar Chart"],
              ["pie", "Pie Chart"],
              ["donut", "Donut"],
              ["line", "Line Chart"],
              ["area", "Area Chart"],
              ["radar", "Radar"],
              ["scatter", "Scatter"],
              ["time", "Time Series"],
            ].map(([type, label]) => (
              <button
                key={type}
                type="button"
                onClick={() => setVisualChart(type)}
                style={{
                  ...styles.chartTypeButton,
                  ...(visualChart === type ? styles.chartTypeButtonActive : {}),
                }}
              >
                {label}
              </button>
            ))}
          </div>

          <div style={styles.visualChartCard}>
            <ReportVisualChart type={visualChart} data={ranking} />
          </div>

        </section>


        {/* ====================================================

            EVALUATION CRITERIA

        ==================================================== */}



        <section

          style={

            styles.section

          }

        >



          <div

            style={

              styles.sectionHeading

            }

          >



            <div>



              <h2

                style={

                  styles.sectionTitle

                }

              >

                Evaluation Criteria

              </h2>





              <p

                style={

                  styles.mutedText

                }

              >

                Detailed comparison based

                on Accuracy, Relevance,

                Clarity, Completeness,

                and Conciseness.

              </p>



            </div>



          </div>





          <EvaluationCriteriaChart

            responses={

              successfulResponses

            }

            ranking={

              ranking

            }

          />



        </section>





        {/* ====================================================

            WINNER

        ==================================================== */}



        {winner && (



          <section

            style={

              styles.section

            }

          >



            <div

              style={

                styles.sectionLabel

              }

            >

              TOP RESULT

            </div>





            <div

              style={

                styles.winnerCard

              }

            >



              <div

                style={

                  styles.trophyBox

                }

              >

                🏆

              </div>





              <div

                style={

                  styles.winnerContent

                }

              >



                <div

                  style={

                    styles.winnerHeader

                  }

                >



                  <div>



                    <span

                      style={

                        styles.winnerLabel

                      }

                    >

                      BEST AI RESPONSE

                    </span>





                    <h2

                      style={

                        styles.winnerName

                      }

                    >

                      {getModelName(

                        winner

                      )}

                    </h2>



                  </div>





                  <div

                    style={

                      styles.winnerScore

                    }

                  >

                    {getScore(

                      winner

                    ).toFixed(2)}

                  </div>



                </div>





                <div

                  style={

                    styles.winnerStats

                  }

                >



                  <div

                    style={

                      styles.statItem

                    }

                  >



                    <span

                      style={

                        styles.statLabel

                      }

                    >

                      Overall Score

                    </span>



                    <strong>

                      {getScore(

                        winner

                      ).toFixed(2)}

                    </strong>



                  </div>





                  <div

                    style={

                      styles.statItem

                    }

                  >



                    <span

                      style={

                        styles.statLabel

                      }

                    >

                      Response Time

                    </span>



                    <strong>

                      {getResponseTime(

                        winner

                      ).toFixed(2)}

                      s

                    </strong>



                  </div>





                  <div

                    style={

                      styles.statItem

                    }

                  >



                    <span

                      style={

                        styles.statLabel

                      }

                    >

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



        <section

          style={

            styles.section

          }

        >



          <div

            style={

              styles.sectionHeading

            }

          >



            <div>



              <h2

                style={

                  styles.sectionTitle

                }

              >

                Model Ranking

              </h2>





              <p

                style={

                  styles.mutedText

                }

              >

                Models ordered by their

                overall evaluation score.

              </p>



            </div>



          </div>





          <div

            style={

              styles.rankingCard

            }

          >



            {ranking.length === 0 ? (



              <div

                style={

                  styles.noData

                }

              >

                No ranking data

                available.

              </div>



            ) : (



              ranking.map(

                (

                  item,

                  index

                ) => (



                  <div

                    key={

                      `rank-${getModelName(

                        item

                      )}-${index}`

                    }

                    style={

                      styles.rankingRow

                    }

                  >



                    <div

                      style={

                        styles.rankLeft

                      }

                    >



                      <span

                        style={

                          styles.rankNumber

                        }

                      >



                        {index === 0

                          ? "🥇"

                          : index === 1

                          ? "🥈"

                          : index === 2

                          ? "🥉"

                          : `#${index + 1}`}



                      </span>





                      <div>



                        <div

                          style={

                            styles.rankModel

                          }

                        >

                          {getModelName(

                            item

                          )}

                        </div>





                        <div

                          style={

                            styles.responseTimeText

                          }

                        >



                          {getResponseTime(

                            item

                          ).toFixed(2)}



                          {" "}seconds



                        </div>



                      </div>



                    </div>





                    <div

                      style={

                        styles.rankRight

                      }

                    >



                      <span

                        style={

                          styles.rankScoreLabel

                        }

                      >

                        SCORE

                      </span>





                      <strong

                        style={

                          styles.rankScore

                        }

                      >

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



        <section

          style={

            styles.section

          }

        >



          <div

            style={

              styles.sectionHeading

            }

          >



            <div>



              <h2

                style={

                  styles.sectionTitle

                }

              >

                Response Time

              </h2>





              <p

                style={

                  styles.mutedText

                }

              >

                Lower values indicate

                faster AI responses.

              </p>



            </div>



          </div>





          <div

            style={

              styles.chartCard

            }

          >



            {

              successfulResponses.length ===

              0

                ? (



                  <div

                    style={

                      styles.noData

                    }

                  >

                    No response-time data

                    available.

                  </div>



                )

                : successfulResponses.map(

                    (

                      item,

                      index

                    ) => {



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

                          ) * 100

                        );





                      return (



                        <div

                          key={

                            `time-${getModelName(

                              item

                            )}-${index}`

                          }

                          style={

                            styles.barRow

                          }

                        >



                          <div

                            style={

                              styles.barLabelRow

                            }

                          >



                            <strong>

                              {getModelName(

                                item

                              )}

                            </strong>





                            <span

                              style={

                                styles.timeValue

                              }

                            >

                              {time.toFixed(

                                2

                              )}

                              s

                            </span>



                          </div>





                          <div

                            style={

                              styles.timeTrack

                            }

                          >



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

            }



          </div>



        </section>





        {/* ====================================================

            REPORT INFORMATION

        ==================================================== */}



        <section

          style={

            styles.reportInfo

          }

        >



          <div>



            <strong>

              Multi AI Response Comparator

            </strong>





            <p

              style={

                styles.reportInfoText

              }

            >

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

            style={

              styles.secondaryButton

            }

          >

            View Responses

          </button>



        </section>



      </main>



    </div>

  );

}





// ============================================================
// MULTI-CHART VISUAL ANALYTICS
// ============================================================

const VISUAL_COLORS = [
  "#10a37f",
  "#6366f1",
  "#f59e0b",
  "#ef4444",
  "#0ea5e9",
  "#8b5cf6",
  "#14b8a6",
  "#f97316",
];

function ReportVisualChart({ type, data }) {
  const items = (Array.isArray(data) ? data : []).map((item, index) => ({
    name: getModelName(item),
    score: getScore(item),
    time: getResponseTime(item),
    color: VISUAL_COLORS[index % VISUAL_COLORS.length],
  }));

  if (items.length === 0) {
    return <div style={styles.noData}>No chart data available.</div>;
  }

  if (type === "pie" || type === "donut") {
    return <PieVisual data={items} donut={type === "donut"} />;
  }

  if (type === "line" || type === "area" || type === "time") {
    return (
      <LineVisual
        data={items}
        area={type === "area"}
        timeSeries={type === "time"}
      />
    );
  }

  if (type === "radar") {
    return <RadarVisual data={items} />;
  }

  if (type === "scatter") {
    return <ScatterVisual data={items} />;
  }

  return <BarVisual data={items} />;
}

function ChartLegend({ data }) {
  return (
    <div style={styles.chartLegend}>
      {data.map((item) => (
        <div key={item.name} style={styles.legendItem}>
          <span style={{ ...styles.legendDot, background: item.color }} />
          <span>{item.name}</span>
        </div>
      ))}
    </div>
  );
}

function BarVisual({ data }) {
  const width = 900;
  const height = 340;
  const left = 58;
  const right = 24;
  const top = 28;
  const bottom = 62;
  const chartWidth = width - left - right;
  const chartHeight = height - top - bottom;
  const max = Math.max(10, ...data.map((item) => item.score));
  const gap = chartWidth / data.length;
  const barWidth = Math.min(86, gap * 0.58);

  return (
    <div style={styles.svgWrap}>
      <svg viewBox={`0 0 ${width} ${height}`} style={styles.chartSvg}>
        {[0, 2, 4, 6, 8, 10].map((tick) => {
          const y = top + chartHeight - (tick / max) * chartHeight;
          return (
            <g key={tick}>
              <line x1={left} y1={y} x2={width - right} y2={y} stroke="#e5e7eb" />
              <text x={left - 12} y={y + 4} textAnchor="end" fontSize="11" fill="#6b7280">
                {tick}
              </text>
            </g>
          );
        })}

        {data.map((item, index) => {
          const x = left + gap * index + (gap - barWidth) / 2;
          const h = (item.score / max) * chartHeight;
          const y = top + chartHeight - h;

          return (
            <g key={item.name}>
              <rect x={x} y={y} width={barWidth} height={h} rx="8" fill={item.color} />
              <text x={x + barWidth / 2} y={y - 8} textAnchor="middle" fontSize="12" fontWeight="700">
                {item.score.toFixed(2)}
              </text>
              <text x={x + barWidth / 2} y={height - 28} textAnchor="middle" fontSize="11" fill="#4b5563">
                {shortLabel(item.name)}
              </text>
            </g>
          );
        })}
      </svg>

      <ChartLegend data={data} />
    </div>
  );
}

function PieVisual({ data, donut }) {
  const total = data.reduce((sum, item) => sum + Math.max(0, item.score), 0) || 1;
  const cx = 180;
  const cy = 165;
  const radius = 118;
  let start = -Math.PI / 2;

  const slices = data.map((item) => {
    const fraction = Math.max(0, item.score) / total;
    const end = start + fraction * Math.PI * 2;
    const path = describeArcSlice(cx, cy, radius, start, end);
    const result = { ...item, path, fraction };
    start = end;
    return result;
  });

  return (
    <div style={styles.pieLayout}>
      <svg viewBox="0 0 360 330" style={styles.pieSvg}>
        {slices.map((slice) => (
          <path
            key={slice.name}
            d={slice.path}
            fill={slice.color}
            stroke="#ffffff"
            strokeWidth="3"
          />
        ))}

        {donut && <circle cx={cx} cy={cy} r="67" fill="#ffffff" />}

        {donut && (
          <>
            <text x={cx} y={cy - 3} textAnchor="middle" fontSize="14" fill="#6b7280">
              Average
            </text>
            <text x={cx} y={cy + 25} textAnchor="middle" fontSize="25" fontWeight="800" fill="#111827">
              {(data.reduce((sum, item) => sum + item.score, 0) / data.length).toFixed(2)}
            </text>
          </>
        )}
      </svg>

      <div style={styles.pieLegend}>
        {slices.map((slice) => (
          <div key={slice.name} style={styles.pieLegendRow}>
            <span style={{ ...styles.legendDot, background: slice.color }} />
            <span style={styles.pieLegendName}>{slice.name}</span>
            <strong>{slice.score.toFixed(2)}</strong>
            <span style={styles.piePercent}>{(slice.fraction * 100).toFixed(1)}%</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function LineVisual({ data, area, timeSeries }) {
  const width = 900;
  const height = 340;
  const left = 58;
  const right = 28;
  const top = 30;
  const bottom = 64;
  const chartWidth = width - left - right;
  const chartHeight = height - top - bottom;
  const values = timeSeries
    ? data.map((item) => item.time)
    : data.map((item) => item.score);
  const max = Math.max(timeSeries ? 1 : 10, ...values) * (timeSeries ? 1.12 : 1);
  const step = data.length > 1 ? chartWidth / (data.length - 1) : 0;

  const points = data.map((item, index) => {
    const value = timeSeries ? item.time : item.score;
    const x = data.length === 1 ? left + chartWidth / 2 : left + index * step;
    const y = top + chartHeight - (value / max) * chartHeight;
    return { x, y, value, item };
  });

  const polyline = points.map((point) => `${point.x},${point.y}`).join(" ");
  const areaPoints =
    `${left},${top + chartHeight} ${polyline} ` +
    `${points[points.length - 1].x},${top + chartHeight}`;

  return (
    <div style={styles.svgWrap}>
      <svg viewBox={`0 0 ${width} ${height}`} style={styles.chartSvg}>
        {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
          const y = top + chartHeight - ratio * chartHeight;
          return (
            <line
              key={ratio}
              x1={left}
              y1={y}
              x2={width - right}
              y2={y}
              stroke="#e5e7eb"
            />
          );
        })}

        {area && (
          <polygon points={areaPoints} fill="#10a37f" opacity="0.14" />
        )}

        <polyline
          points={polyline}
          fill="none"
          stroke="#10a37f"
          strokeWidth="4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {points.map(({ x, y, value, item }) => (
          <g key={item.name}>
            <circle cx={x} cy={y} r="7" fill={item.color} stroke="#ffffff" strokeWidth="3" />
            <text x={x} y={y - 13} textAnchor="middle" fontSize="11" fontWeight="700">
              {value.toFixed(2)}{timeSeries ? "s" : ""}
            </text>
            <text x={x} y={height - 29} textAnchor="middle" fontSize="11" fill="#4b5563">
              {shortLabel(item.name)}
            </text>
          </g>
        ))}
      </svg>

      <ChartLegend data={data} />
    </div>
  );
}

function RadarVisual({ data }) {
  const width = 720;
  const height = 390;
  const cx = width / 2;
  const cy = 185;
  const radius = 132;
  const count = data.length;
  const max = Math.max(10, ...data.map((item) => item.score));

  const pointAt = (index, scale) => {
    const angle = -Math.PI / 2 + (index * Math.PI * 2) / count;
    return [
      cx + Math.cos(angle) * radius * scale,
      cy + Math.sin(angle) * radius * scale,
    ];
  };

  const scorePoints = data
    .map((item, index) => pointAt(index, item.score / max).join(","))
    .join(" ");

  return (
    <div style={styles.svgWrap}>
      <svg viewBox={`0 0 ${width} ${height}`} style={styles.radarSvg}>
        {[0.25, 0.5, 0.75, 1].map((scale) => (
          <polygon
            key={scale}
            points={data.map((item, index) => pointAt(index, scale).join(",")).join(" ")}
            fill="none"
            stroke="#d1d5db"
          />
        ))}

        {data.map((item, index) => {
          const [x, y] = pointAt(index, 1);
          const [lx, ly] = pointAt(index, 1.18);

          return (
            <g key={item.name}>
              <line x1={cx} y1={cy} x2={x} y2={y} stroke="#e5e7eb" />
              <text x={lx} y={ly} textAnchor="middle" fontSize="11" fill="#4b5563">
                {shortLabel(item.name)}
              </text>
            </g>
          );
        })}

        <polygon
          points={scorePoints}
          fill="#10a37f"
          opacity="0.18"
          stroke="#10a37f"
          strokeWidth="3"
        />

        {data.map((item, index) => {
          const [x, y] = pointAt(index, item.score / max);
          return <circle key={item.name} cx={x} cy={y} r="6" fill={item.color} />;
        })}
      </svg>

      <ChartLegend data={data} />
    </div>
  );
}

function ScatterVisual({ data }) {
  const width = 900;
  const height = 350;
  const left = 65;
  const right = 35;
  const top = 30;
  const bottom = 65;
  const chartWidth = width - left - right;
  const chartHeight = height - top - bottom;
  const maxTime = Math.max(1, ...data.map((item) => item.time)) * 1.12;
  const maxScore = Math.max(10, ...data.map((item) => item.score));

  return (
    <div style={styles.svgWrap}>
      <svg viewBox={`0 0 ${width} ${height}`} style={styles.chartSvg}>
        <line x1={left} y1={top} x2={left} y2={top + chartHeight} stroke="#9ca3af" />
        <line x1={left} y1={top + chartHeight} x2={width - right} y2={top + chartHeight} stroke="#9ca3af" />

        <text x={width / 2} y={height - 17} textAnchor="middle" fontSize="12" fill="#6b7280">
          Response Time (seconds)
        </text>

        <text
          x="17"
          y={height / 2}
          textAnchor="middle"
          fontSize="12"
          fill="#6b7280"
          transform={`rotate(-90 17 ${height / 2})`}
        >
          Score
        </text>

        {data.map((item) => {
          const x = left + (item.time / maxTime) * chartWidth;
          const y = top + chartHeight - (item.score / maxScore) * chartHeight;

          return (
            <g key={item.name}>
              <circle cx={x} cy={y} r="10" fill={item.color} opacity="0.88" />
              <text x={x + 14} y={y - 11} fontSize="11" fontWeight="700">
                {shortLabel(item.name)}
              </text>
              <text x={x + 14} y={y + 5} fontSize="10" fill="#6b7280">
                {item.score.toFixed(2)} / {item.time.toFixed(2)}s
              </text>
            </g>
          );
        })}
      </svg>

      <ChartLegend data={data} />
    </div>
  );
}

function shortLabel(value) {
  const label = String(value || "AI");
  return label.length > 16 ? `${label.slice(0, 14)}…` : label;
}

function polarPoint(cx, cy, radius, angle) {
  return [
    cx + Math.cos(angle) * radius,
    cy + Math.sin(angle) * radius,
  ];
}

function describeArcSlice(cx, cy, radius, startAngle, endAngle) {
  const [x1, y1] = polarPoint(cx, cy, radius, startAngle);
  const [x2, y2] = polarPoint(cx, cy, radius, endAngle);
  const largeArc = endAngle - startAngle > Math.PI ? 1 : 0;

  return [
    `M ${cx} ${cy}`,
    `L ${x1} ${y1}`,
    `A ${radius} ${radius} 0 ${largeArc} 1 ${x2} ${y2}`,
    "Z",
  ].join(" ");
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



    <div

      style={

        styles.summaryCard

      }

    >



      <div

        style={

          styles.summaryIcon

        }

      >

        {icon}

      </div>





      <div

        style={

          styles.summaryContent

        }

      >



        <div

          style={

            styles.summaryLabel

          }

        >

          {title}

        </div>





        <div

          style={

            styles.summaryValue

          }

        >

          {value}

        </div>





        <div

          style={

            styles.summaryDescription

          }

        >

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



  // ==========================================================

  // PAGE / SCROLLING

  // ==========================================================



  page: {

    width: "100%",



    height: "100vh",



    minHeight: 0,



    overflowX: "hidden",



    overflowY: "auto",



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





  // ==========================================================

  // HEADER

  // ==========================================================



  topBar: {

    position:

      "sticky",



    top: 0,



    zIndex: 100,



    width: "100%",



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

    margin:

      "0 0 10px",



    padding: 0,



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

    margin: 0,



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



    flexShrink: 0,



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





  // ==========================================================

  // CONTENT

  // ==========================================================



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

    width:

      "100%",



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



    gap:

      "16px",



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

    margin: 0,



    color:

      "#777777",



    fontSize:

      "13px",



    lineHeight: 1.6,

  },





  // ==========================================================

  // PROMPT

  // ==========================================================



  promptCard: {

    width:

      "100%",



    padding:

      "17px 19px",



    boxSizing:

      "border-box",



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





  // ==========================================================

  // SUMMARY

  // ==========================================================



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

    minWidth: 0,



    display:

      "flex",



    alignItems:

      "center",



    gap:

      "14px",



    padding:

      "18px",



    boxSizing:

      "border-box",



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



    flexShrink: 0,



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

    minWidth: 0,



    flex: 1,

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



    fontSize:

      "19px",



    fontWeight:

      "700",



    textOverflow:

      "ellipsis",



    whiteSpace:

      "nowrap",

  },





  summaryDescription: {

    marginTop:

      "3px",



    color:

      "#999999",



    fontSize:

      "10px",

  },





  // ==========================================================

  // CHART

  // ==========================================================



  chartCard: {

    width:

      "100%",



    padding:

      "21px",



    boxSizing:

      "border-box",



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

    minWidth: 0,



    display:

      "flex",



    alignItems:

      "center",



    gap:

      "9px",

  },





  positionBadge: {

    width:

      "23px",



    height:

      "23px",



    flexShrink: 0,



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

    flexShrink: 0,



    fontSize:

      "13px",

  },





  barTrack: {

    width:

      "100%",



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





  // ==========================================================

  // WINNER

  // ==========================================================



  winnerCard: {

    width:

      "100%",



    display:

      "flex",



    alignItems:

      "center",



    gap:

      "20px",



    padding:

      "23px",



    boxSizing:

      "border-box",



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



    flexShrink: 0,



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

    minWidth: 0,



    flex: 1,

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

    flexShrink: 0,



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





  // ==========================================================

  // RANKING

  // ==========================================================



  rankingCard: {

    width:

      "100%",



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

    minWidth: 0,



    display:

      "flex",



    alignItems:

      "center",



    gap:

      "12px",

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

    flexShrink: 0,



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





  // ==========================================================

  // RESPONSE TIME

  // ==========================================================



  timeValue: {

    flexShrink: 0,



    fontWeight:

      "600",

  },





  timeTrack: {

    width:

      "100%",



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





  // ==========================================================

  // EMPTY / NO DATA

  // ==========================================================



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





  emptyContainer: {

    width:

      "100%",



    display:

      "flex",



    justifyContent:

      "center",



    padding:

      "80px 20px",



    boxSizing:

      "border-box",

  },





  emptyState: {

    width:

      "min(480px, 100%)",



    padding:

      "38px",



    boxSizing:

      "border-box",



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





  // ==========================================================

  // FOOTER

  // ==========================================================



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



    boxSizing:

      "border-box",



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





  // ==========================================================

  // BUTTONS

  // ==========================================================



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





  secondaryButton: {

    flexShrink: 0,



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




  // ==========================================================
  // VISUAL ANALYTICS
  // ==========================================================

  visualToolbar: {
    display: "flex",
    flexWrap: "wrap",
    gap: "8px",
    margin: "0 0 12px",
  },

  chartTypeButton: {
    padding: "8px 12px",
    border: "1px solid #dddddd",
    borderRadius: "9px",
    background: "#ffffff",
    color: "#4b5563",
    fontFamily: "inherit",
    fontSize: "11px",
    fontWeight: "650",
    cursor: "pointer",
  },

  chartTypeButtonActive: {
    borderColor: "#10a37f",
    background: "#eef8f5",
    color: "#0b8064",
  },

  visualChartCard: {
    width: "100%",
    minHeight: "360px",
    padding: "18px",
    boxSizing: "border-box",
    border: "1px solid #e2e2e2",
    borderRadius: "14px",
    background: "#ffffff",
    overflow: "hidden",
  },

  svgWrap: {
    width: "100%",
    overflowX: "auto",
  },

  chartSvg: {
    display: "block",
    width: "100%",
    minWidth: "620px",
    height: "auto",
  },

  radarSvg: {
    display: "block",
    width: "100%",
    maxWidth: "720px",
    minWidth: "520px",
    height: "auto",
    margin: "0 auto",
  },

  chartLegend: {
    display: "flex",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: "10px 18px",
    marginTop: "8px",
    color: "#4b5563",
    fontSize: "11px",
  },

  legendItem: {
    display: "inline-flex",
    alignItems: "center",
    gap: "6px",
  },

  legendDot: {
    width: "9px",
    height: "9px",
    flexShrink: 0,
    borderRadius: "50%",
  },

  pieLayout: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexWrap: "wrap",
    gap: "24px",
  },

  pieSvg: {
    width: "min(360px, 100%)",
    height: "auto",
  },

  pieLegend: {
    width: "min(430px, 100%)",
    display: "grid",
    gap: "10px",
  },

  pieLegendRow: {
    display: "grid",
    gridTemplateColumns: "12px minmax(120px, 1fr) auto auto",
    alignItems: "center",
    gap: "9px",
    padding: "9px 10px",
    borderRadius: "9px",
    background: "#f8fafc",
    fontSize: "11px",
  },

  pieLegendName: {
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },

  piePercent: {
    color: "#6b7280",
    minWidth: "48px",
    textAlign: "right",
  },

};





export default AIReport;