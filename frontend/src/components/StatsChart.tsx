import {
  ArcElement,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LinearScale,
  Title,
  Tooltip,
} from "chart.js";
import { Bar, Pie } from "react-chartjs-2";

ChartJS.register(ArcElement, CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

type Props = {
  title: string;
  dataMap: Record<string, number>;
  type?: "pie" | "bar";
};

const palette = ["#0ea5e9", "#22c55e", "#f59e0b", "#ef4444", "#6366f1", "#14b8a6"];

export default function StatsChart({ title, dataMap, type = "pie" }: Props) {
  const labels = Object.keys(dataMap);
  const values = Object.values(dataMap);

  if (labels.length === 0) {
    return (
      <div className="chart-card">
        <h3>{title}</h3>
        <p>No data yet.</p>
      </div>
    );
  }

  const data = {
    labels,
    datasets: [
      {
        label: title,
        data: values,
        backgroundColor: palette.slice(0, labels.length),
        borderWidth: 1,
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: "bottom" as const,
      },
    },
  };

  return (
    <div className="chart-card">
      <h3>{title}</h3>
      <div className="chart-canvas-wrap">
        {type === "bar" ? <Bar data={data} options={options} /> : <Pie data={data} options={options} />}
      </div>
    </div>
  );
}
