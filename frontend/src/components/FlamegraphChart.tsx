"use client";
import { useRef, useEffect } from "react";
import * as d3 from "d3";
import { FlameNode } from "@/lib/types";

interface Props { root: FlameNode; width?: number; }

export function FlamegraphChart({ root, width = 700 }: Props) {
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    if (!svgRef.current) return;
    const HEIGHT = 300;
    const svg = d3.select(svgRef.current);
    svg.selectAll("*").remove();

    const hierarchy = d3.hierarchy<FlameNode>(root, (d) => d.children)
      .sum((d) => (d.children?.length ? 0 : d.value))
      .sort((a, b) => (b.value ?? 0) - (a.value ?? 0));

    const partition = d3.partition<FlameNode>().size([width, HEIGHT]).padding(1);
    partition(hierarchy);

    const color = d3.scaleOrdinal(d3.schemeTableau10);

    const g = svg.append("g");

    const cell = g.selectAll<SVGGElement, d3.HierarchyRectangularNode<FlameNode>>("g")
      .data((hierarchy as d3.HierarchyRectangularNode<FlameNode>).descendants())
      .join("g")
      .attr("transform", (d) => `translate(${d.x0},${d.y0})`);

    cell.append("rect")
      .attr("width", (d) => d.x1 - d.x0)
      .attr("height", (d) => d.y1 - d.y0)
      .attr("fill", (d) => color(d.data.name))
      .attr("rx", 2)
      .append("title")
      .text((d) => `${d.data.name}\n${d.value?.toLocaleString()} gas`);

    cell.append("text")
      .attr("x", 4)
      .attr("y", 13)
      .attr("fill", "#fff")
      .attr("font-size", 11)
      .text((d) => {
        const w = d.x1 - d.x0;
        return w > 50 ? d.data.name.slice(0, Math.floor(w / 7)) : "";
      });
  }, [root, width]);

  return <svg ref={svgRef} width={width} height={300} style={{ display: "block" }} />;
}
