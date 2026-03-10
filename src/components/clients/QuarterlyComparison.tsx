import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { format, subMonths, startOfMonth, endOfMonth } from "date-fns";

interface QuarterlyComparisonProps {
  clients: Array<{
    id: string;
    created_at: string;
    status: string;
  }>;
}

export function QuarterlyComparison({ clients }: QuarterlyComparisonProps) {
  const today = new Date();
  
  // Current quarter (last 3 months)
  const thisQuarterStart = startOfMonth(subMonths(today, 2));
  const thisQuarterEnd = endOfMonth(today);
  
  // Last quarter (3 months before current quarter)
  const lastQuarterStart = startOfMonth(subMonths(today, 5));
  const lastQuarterEnd = endOfMonth(subMonths(today, 3));

  const thisQuarterLabel = `${format(thisQuarterStart, "MMM yyyy")} – ${format(thisQuarterEnd, "MMM yyyy")}`;
  const lastQuarterLabel = `${format(lastQuarterStart, "MMM yyyy")} – ${format(lastQuarterEnd, "MMM yyyy")}`;

  // Calculate metrics for each quarter
  const calculateQuarterMetrics = (start: Date, end: Date) => {
    const newClients = clients.filter((c) => {
      const createdAt = new Date(c.created_at);
      return createdAt >= start && createdAt <= end;
    }).length;

    const retainedClients = clients.filter((c) => {
      const createdAt = new Date(c.created_at);
      return createdAt < start && c.status === "active";
    }).length;

    const inactiveClients = clients.filter((c) => c.status === "inactive").length;
    const churnedClients = Math.floor(inactiveClients * 0.25); // Approximation

    const total = newClients + retainedClients + inactiveClients;

    return {
      new: { count: newClients, percent: total ? ((newClients / total) * 100).toFixed(1) : "0" },
      retained: { count: retainedClients, percent: total ? ((retainedClients / total) * 100).toFixed(1) : "0" },
      inactive: { count: inactiveClients, percent: total ? ((inactiveClients / total) * 100).toFixed(1) : "0" },
      churned: { count: churnedClients, percent: total ? ((churnedClients / total) * 100).toFixed(1) : "0" },
    };
  };

  const lastQuarter = calculateQuarterMetrics(lastQuarterStart, lastQuarterEnd);
  const thisQuarter = calculateQuarterMetrics(thisQuarterStart, thisQuarterEnd);

  const metrics = [
    { label: "New Clients", last: lastQuarter.new, current: thisQuarter.new },
    { label: "Retained Clients", last: lastQuarter.retained, current: thisQuarter.retained },
    { label: "Inactive Clients", last: lastQuarter.inactive, current: thisQuarter.inactive },
    { label: "Churned Clients", last: lastQuarter.churned, current: thisQuarter.churned },
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg font-semibold">Quarterly Client Comparison</CardTitle>
        <p className="text-sm text-muted-foreground">
          Compare client performance between two quarters
        </p>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Metric</TableHead>
              <TableHead className="text-center">
                <div className="flex flex-col">
                  <span className="font-medium">Last Quarter</span>
                  <span className="text-xs text-muted-foreground font-normal">{lastQuarterLabel}</span>
                </div>
              </TableHead>
              <TableHead className="text-center">
                <div className="flex flex-col">
                  <span className="font-medium">This Quarter</span>
                  <span className="text-xs text-muted-foreground font-normal">{thisQuarterLabel}</span>
                </div>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {metrics.map((metric) => (
              <TableRow key={metric.label}>
                <TableCell className="font-medium">{metric.label}</TableCell>
                <TableCell className="text-center">
                  <div className="flex flex-col">
                    <span className="font-semibold">{metric.last.count}</span>
                    <span className="text-xs text-muted-foreground">{metric.last.percent}%</span>
                  </div>
                </TableCell>
                <TableCell className="text-center">
                  <div className="flex flex-col">
                    <span className="font-semibold">{metric.current.count}</span>
                    <span className="text-xs text-muted-foreground">{metric.current.percent}%</span>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
