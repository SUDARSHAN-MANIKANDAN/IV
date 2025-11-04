import React, { useEffect, useState } from "react";
import {
  BarChart, Bar,
  LineChart, Line,
  PieChart, Pie, Cell,
  CartesianGrid, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer,
  AreaChart, Area, ComposedChart
} from "recharts";
import { loadAndPrepare } from "./loadAndPrepare";

export default function App() {
  const [data, setData] = useState([]);

  useEffect(() => {
    loadAndPrepare().then(setData);
  }, []);

  if (data.length === 0)
    return (
      <div className="text-center p-10 text-orange-400 text-xl bg-gray-950 min-h-screen">
        Loading data...
      </div>
    );

  const avg = (arr, key) => arr.reduce((s, r) => s + (r[key] || 0), 0) / arr.length;
  const passRate = (data.filter(d => d.passFlag === "Pass").length / data.length * 100).toFixed(1);

  // --- Derived sets ---
  const gradeDist = [
    { range: "0-5", count: data.filter(d => d.avgFinal < 6).length },
    { range: "6-9", count: data.filter(d => d.avgFinal >= 6 && d.avgFinal < 10).length },
    { range: "10-14", count: data.filter(d => d.avgFinal >= 10 && d.avgFinal < 15).length },
    { range: "15-20", count: data.filter(d => d.avgFinal >= 15).length },
  ];

  const studyData = [1, 2, 3, 4].map(s => ({
    studytime: s,
    avgGrade: avg(data.filter(d => d.studytime === s), "avgFinal") || 0
  }));

  const failureData = [...new Set(data.map(d => d.failures))].sort((a,b)=>a-b).map(f => ({
    failures: f,
    avgGrade: avg(data.filter(d => d.failures === f), "avgFinal") || 0
  }));

  const absenceDist = [...new Set(data.map(d => d.absenceBucket))].map(a => ({
    absence: a,
    count: data.filter(d => d.absenceBucket === a).length
  }));

  const genderPerf = ["M", "F"].map(g => {
    const group = data.filter(d => d.sex === g);
    return {
      gender: g,
      avgGrade: avg(group, "avgFinal") || 0,
      passRate: (group.filter(x => x.passFlag === "Pass").length / group.length * 100).toFixed(1)
    };
  });

  const subjPerf = ["Math", "Portuguese", "Both"].map(s => ({
    subject: s,
    avg: avg(data.filter(d => d._subject === s), "avgFinal") || 0
  }));

  // --- New Health vs Grade Chart ---
  const healthData = [...new Set(data.map(d => d.health))].sort().map(h => ({
    health: h,
    avgGrade: avg(data.filter(d => d.health === h), "avgFinal") || 0,
    count: data.filter(d => d.health === h).length
  }));

  const COLORS = ["#f59e0b", "#fb923c", "#f97316", "#ea580c"];

  return (
    <div className="min-h-screen bg-gray-950 text-white p-6">
      <h1 className="text-3xl font-bold text-center mb-6 text-orange-400">
        Student Performance Dashboard
      </h1>

      {/* KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <KpiCard title="Average Grade" value={avg(data, "avgFinal").toFixed(2)} color="bg-orange-600" />
        <KpiCard title="Pass Rate" value={`${passRate}%`} color="bg-orange-500" />
        <KpiCard title="Total Students" value={data.length} color="bg-orange-700" />
        <KpiCard title="Unique Schools" value={new Set(data.map(d => d.school)).size} color="bg-orange-800" />
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">

        {/* 1. Grade Distribution */}
        <ChartCard title="Grade Distribution">
          <BarChart data={gradeDist}>
            <CartesianGrid stroke="#374151" />
            <XAxis dataKey="range" stroke="#d1d5db" />
            <YAxis stroke="#d1d5db" />
            <Tooltip contentStyle={{ backgroundColor: "#1f2937", color: "#fff" }} />
            <Legend />
            <Bar dataKey="count" fill="#f59e0b" />
          </BarChart>
        </ChartCard>

        {/* 2. Study Time vs Avg Grade */}
        <ChartCard title="Study Time vs Avg Grade">
          <LineChart data={studyData}>
            <CartesianGrid stroke="#374151" />
            <XAxis dataKey="studytime" stroke="#d1d5db" label={{ value: "Study Time (1–4)", position: "insideBottom", dy: 8, fill: "#ccc" }} />
            <YAxis stroke="#d1d5db" label={{ value: "Avg Grade", angle: -90, position: "insideLeft", fill: "#ccc" }} />
            <Tooltip contentStyle={{ backgroundColor: "#1f2937", color: "#fff" }} />
            <Legend />
            <Line type="monotone" dataKey="avgGrade" stroke="#fb923c" strokeWidth={3} />
          </LineChart>
        </ChartCard>

        {/* 3. Failures vs Avg Grade */}
        <ChartCard title="Failures vs Avg Grade">
          <BarChart data={failureData}>
            <CartesianGrid stroke="#374151" />
            <XAxis dataKey="failures" stroke="#d1d5db" label={{ value: "Failures", position: "insideBottom", dy: 5, fill: "#ccc" }} />
            <YAxis stroke="#d1d5db" label={{ value: "Avg Grade", angle: -90, position: "insideLeft", fill: "#ccc" }} />
            <Tooltip contentStyle={{ backgroundColor: "#1f2937", color: "#fff" }} />
            <Legend />
            <Bar dataKey="avgGrade" fill="#f97316"  />
          </BarChart>
        </ChartCard>

        {/* 4. Absence Distribution */}
        <ChartCard title="Absence Distribution">
          <PieChart>
            <Pie data={absenceDist} dataKey="count" nameKey="absence" outerRadius={70}>
              {absenceDist.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
            </Pie>
            <Tooltip contentStyle={{ backgroundColor: "#1f2937", color: "#fff" }} />
            <Legend />
          </PieChart>
        </ChartCard>

        {/* 5. Gender vs Performance */}
        <ChartCard title="Gender vs Performance">
          <ComposedChart data={genderPerf}>
            <CartesianGrid stroke="#374151" />
            <XAxis dataKey="gender" stroke="#d1d5db" />
            <YAxis yAxisId="left" stroke="#f59e0b" />
            <YAxis yAxisId="right" orientation="right" stroke="#fb923c" />
            <Tooltip contentStyle={{ backgroundColor: "#1f2937", color: "#fff" }} />
            <Legend />
            <Bar yAxisId="left" dataKey="avgGrade" fill="#f59e0b" barSize={35} name="Avg Grade" />
            <Line yAxisId="right" type="monotone" dataKey="passRate" stroke="#fb923c" strokeWidth={3} name="Pass %" />
          </ComposedChart>
        </ChartCard>

        {/* 6. Subject Comparison */}
        <ChartCard title="Subject Comparison">
          <BarChart data={subjPerf}>
            <CartesianGrid stroke="#374151" />
            <XAxis dataKey="subject" stroke="#d1d5db" />
            <YAxis stroke="#d1d5db" />
            <Tooltip contentStyle={{ backgroundColor: "#1f2937", color: "#fff" }} />
            <Legend />
            <Bar dataKey="avg" fill="#fb923c" />
          </BarChart>
        </ChartCard>

        {/* 7. Health vs Grade */}
        <ChartCard title="Health vs Average Grade">
          <LineChart data={healthData}>
            <CartesianGrid stroke="#374151" />
            <XAxis dataKey="health" stroke="#d1d5db" label={{ value: "Health (1–5)", position: "insideBottom", dy: 5, fill: "#ccc" }} />
            <YAxis stroke="#d1d5db" label={{ value: "Avg Grade", angle: -90, position: "insideLeft", fill: "#ccc" }} />
            <Tooltip contentStyle={{ backgroundColor: "#1f2937", color: "#fff" }} />
            <Legend />
            <Line type="monotone" dataKey="avgGrade" stroke="#fb923c" strokeWidth={3} />
          </LineChart>
        </ChartCard>

        {/* 8. Overall Grade Distribution (Area) */}
        <ChartCard title="Overall Grade Distribution">
          <AreaChart data={gradeDist}>
            <defs>
              <linearGradient id="colorGrade" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.8} />
                <stop offset="95%" stopColor="#f59e0b" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke="#374151" />
            <XAxis dataKey="range" stroke="#d1d5db" />
            <YAxis stroke="#d1d5db" />
            <Tooltip contentStyle={{ backgroundColor: "#1f2937", color: "#fff" }} />
            <Legend />
            <Area type="monotone" dataKey="count" stroke="#f59e0b" fillOpacity={1} fill="url(#colorGrade)" />
          </AreaChart>
        </ChartCard>

        {/* 9. Student Index vs Grade */}
        <ChartCard title="Overall Grade Trend">
          <AreaChart data={data.map((d, i) => ({ index: i + 1, avgFinal: d.avgFinal }))}>
            <defs>
              <linearGradient id="trendColor" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#f97316" stopOpacity={0.8} />
                <stop offset="95%" stopColor="#f97316" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#444" />
            <XAxis dataKey="index" tick={{ fill: "#ccc" }} label={{ value: "Student Index", position: "insideBottom", dy: 20, fill: "#ccc" }} />
            <YAxis tick={{ fill: "#ccc" }} label={{ value: "Avg Grade", angle: -90, position: "insideLeft", fill: "#ccc" }} />
            <Tooltip contentStyle={{ backgroundColor: "#1f2937", border: "none" }} />
            <Area type="monotone" dataKey="avgFinal" stroke="#f97316" strokeWidth={2} fillOpacity={1} fill="url(#trendColor)" />
          </AreaChart>
        </ChartCard>

      </div>
    </div>
  );
}

// --- Components ---
function ChartCard({ title, children }) {
  return (
    <div className="bg-gray-900 p-3 rounded-xl shadow flex flex-col items-center">
      <h3 className="text-center font-semibold mb-2 text-orange-400">{title}</h3>
      <ResponsiveContainer width="100%" height={250}>
        {children}
      </ResponsiveContainer>
    </div>
  );
}

function KpiCard({ title, value, color }) {
  return (
    <div className={`${color} text-white p-3 rounded-xl shadow text-center`}>
      <h2 className="text-sm">{title}</h2>
      <p className="text-2xl font-bold">{value}</p>
    </div>
  );
}
