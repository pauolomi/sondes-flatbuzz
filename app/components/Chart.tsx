"use client";

import { useEffect, useRef } from "react";
import type { Record } from "../api/dades/route";

interface PlotlyStatic {
  newPlot(el: HTMLElement, data: object[], layout?: object, config?: object): void;
  purge(el: HTMLElement): void;
}

interface Props {
  data: Record[];
  title: string;
  traces: {
    key: keyof Record;
    name: string;
    color: string;
    yaxis?: string;
    dash?: string;
  }[];
  yLabel: string;
  y2Label?: string;
  fill?: boolean;
}

export default function Chart({ data, title, traces, yLabel, y2Label, fill }: Props) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!ref.current || !data.length) return;
    const el = ref.current;

    import("plotly.js-dist-min").then((mod) => {
      const Plotly = mod.default as unknown as PlotlyStatic;
      const x = data.map((r) => r.dt);

      const plotTraces = traces.map((t) => ({
        x,
        y: data.map((r) => r[t.key]),
        name: t.name,
        type: "scatter",
        mode: "lines",
        line: { color: t.color, width: 2, dash: t.dash ?? "solid" },
        yaxis: t.yaxis ?? "y",
        ...(fill ? { fill: "tozeroy", fillcolor: t.color + "18" } : {}),
      }));

      const layout = {
        margin: { t: 10, r: y2Label ? 55 : 20, l: 55, b: 50 },
        paper_bgcolor: "white",
        plot_bgcolor: "#f8fafc",
        hovermode: "x unified",
        legend: { orientation: "h", y: -0.22, font: { size: 12 } },
        xaxis: { type: "date", tickformat: "%d/%m %H:%M", gridcolor: "#e2e8f0", tickfont: { size: 11 } },
        yaxis: { title: yLabel, gridcolor: "#e2e8f0", tickfont: { size: 11 } },
        ...(y2Label ? { yaxis2: { title: y2Label, overlaying: "y", side: "right", gridcolor: "#e2e8f0" } } : {}),
        font: { family: "Inter, system-ui, sans-serif", size: 12 },
      };

      const config = {
        responsive: true,
        displayModeBar: true,
        modeBarButtonsToRemove: ["select2d", "lasso2d", "toggleSpikelines"],
        toImageButtonOptions: { format: "png", filename: title },
      };

      Plotly.newPlot(el, plotTraces, layout, config);
    });

    return () => {
      import("plotly.js-dist-min").then((mod) => {
        (mod.default as unknown as PlotlyStatic).purge(el);
      });
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-4">
      <h2 className="text-sm font-semibold text-slate-500 mb-2 uppercase tracking-wide">{title}</h2>
      {data.length === 0 ? (
        <p className="text-center text-slate-400 py-12">Sense dades</p>
      ) : (
        <div ref={ref} style={{ height: 260 }} />
      )}
    </div>
  );
}
