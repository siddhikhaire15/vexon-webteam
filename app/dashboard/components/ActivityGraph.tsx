"use client";

import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

type Point = { date: string; count: number };

function labelDate(input: string) {
  const d = new Date(input);
  return Number.isNaN(d.getTime()) ? input : d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export default function ActivityGraph({ data }: { data: Point[] }) {
  return (
    <div className="activity-graph-wrap">
      <ResponsiveContainer width="100%" height={280}>
        <AreaChart data={data} margin={{ top: 12, right: 12, left: 0, bottom: 4 }}>
          <defs>
            <linearGradient id="activityFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#5A76BF" stopOpacity={0.24} />
              <stop offset="100%" stopColor="#5A76BF" stopOpacity={0.03} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#d7e1f5" />
          <XAxis
            dataKey="date"
            tickFormatter={labelDate}
            tick={{ fill: "#4a5d87", fontSize: 12, fontFamily: "Poppins, Inter, system-ui", fontWeight: 500 }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            allowDecimals={false}
            tick={{ fill: "#4a5d87", fontSize: 12, fontFamily: "Poppins, Inter, system-ui", fontWeight: 500 }}
            axisLine={false}
            tickLine={false}
            width={28}
          />
          <Tooltip
            contentStyle={{ borderRadius: 10, border: "1px solid #eceff6", boxShadow: "0 10px 24px rgba(31, 41, 55, 0.12)" }}
            labelFormatter={labelDate}
            formatter={(value: number) => [value, "Reads"]}
          />
          <Area type="monotone" dataKey="count" stroke="#2F4B86" strokeWidth={3} fill="url(#activityFill)" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
