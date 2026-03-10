import { useState } from "react";
import {
  Code,
  Search,
  Loader2,
  Plus,
  X,
  Filter,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useEmployees } from "@/hooks/useEmployees";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useUserOrganization } from "@/hooks/useUserOrganization";

const TECH_CATEGORIES = [
  { value: "all", label: "All Categories" },
  { value: "frontend", label: "Frontend" },
  { value: "backend", label: "Backend" },
  { value: "database", label: "Database" },
  { value: "devops", label: "DevOps" },
  { value: "mobile", label: "Mobile" },
  { value: "qa", label: "QA" },
  { value: "fullstack", label: "Full Stack" },
];

export default function EmployeeTechStackPage() {
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [techSearch, setTechSearch] = useState("");
  const [selectedTechs, setSelectedTechs] = useState<string[]>([]);

  const { employees, isLoading: loadingEmployees } = useEmployees();
  const { organization } = useUserOrganization();

  // Fetch all tech stacks
  const { data: techStacks, isLoading: loadingTech } = useQuery({
    queryKey: ["all-tech-stacks", organization?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("employee_tech_stack")
        .select("*");
      if (error) throw error;
      return data;
    },
    enabled: !!organization?.id,
  });

  // Get unique technologies for search
  const allTechnologies = [...new Set(techStacks?.flatMap(ts => ts.technologies) || [])];

  const addTechFilter = () => {
    if (techSearch.trim() && !selectedTechs.includes(techSearch.trim())) {
      setSelectedTechs([...selectedTechs, techSearch.trim()]);
      setTechSearch("");
    }
  };

  const removeTechFilter = (tech: string) => {
    setSelectedTechs(selectedTechs.filter(t => t !== tech));
  };

  // Filter employees by tech stack
  const employeesWithTech = employees.map(emp => {
    const empTech = techStacks?.filter(ts => ts.employee_id === emp.id) || [];
    return {
      ...emp,
      techStack: empTech,
      allTechnologies: empTech.flatMap(ts => ts.technologies),
    };
  });

  const filteredEmployees = employeesWithTech.filter(emp => {
    const matchesSearch = 
      `${emp.first_name} ${emp.last_name}`.toLowerCase().includes(search.toLowerCase()) ||
      emp.email.toLowerCase().includes(search.toLowerCase());

    const matchesCategory = categoryFilter === "all" || 
      emp.techStack.some(ts => ts.category === categoryFilter);

    const matchesTechs = selectedTechs.length === 0 ||
      selectedTechs.every(tech => 
        emp.allTechnologies.some(t => t.toLowerCase().includes(tech.toLowerCase()))
      );

    return matchesSearch && matchesCategory && matchesTechs;
  });

  const isLoading = loadingEmployees || loadingTech;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-foreground">Employee Tech Stack</h1>
        <p className="text-muted-foreground mt-1">
          Search employees by technology skills and expertise
        </p>
      </div>

      {/* Filters */}
      <div className="p-4 rounded-xl bg-card border border-border space-y-4">
        <div className="flex flex-wrap gap-3">
          <div className="relative flex-1 min-w-[200px] max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search employees..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10"
            />
          </div>
          <Select value={categoryFilter} onValueChange={setCategoryFilter}>
            <SelectTrigger className="w-[160px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {TECH_CATEGORIES.map(cat => (
                <SelectItem key={cat.value} value={cat.value}>{cat.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Technology search */}
        <div className="space-y-2">
          <div className="flex gap-2">
            <div className="relative flex-1 max-w-md">
              <Code className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by technology (e.g., React, Node.js)..."
                value={techSearch}
                onChange={(e) => setTechSearch(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && addTechFilter()}
                className="pl-10"
                list="tech-suggestions"
              />
              <datalist id="tech-suggestions">
                {allTechnologies.slice(0, 10).map(tech => (
                  <option key={tech} value={tech} />
                ))}
              </datalist>
            </div>
            <Button variant="outline" onClick={addTechFilter}>
              <Plus className="h-4 w-4" />
            </Button>
          </div>
          {selectedTechs.length > 0 && (
            <div className="flex flex-wrap gap-2">
              <span className="text-sm text-muted-foreground">Filtering by:</span>
              {selectedTechs.map(tech => (
                <Badge
                  key={tech}
                  variant="secondary"
                  className="cursor-pointer hover:bg-destructive/20"
                  onClick={() => removeTechFilter(tech)}
                >
                  {tech} <X className="h-3 w-3 ml-1" />
                </Badge>
              ))}
            </div>
          )}
        </div>

        <p className="text-sm text-muted-foreground">
          Found {filteredEmployees.length} employees
        </p>
      </div>

      {/* Results Table */}
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/30">
              <TableHead>Employee</TableHead>
              <TableHead>Department</TableHead>
              <TableHead>Categories</TableHead>
              <TableHead>Technologies</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredEmployees.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} className="text-center py-8 text-muted-foreground">
                  No employees found with matching skills
                </TableCell>
              </TableRow>
            ) : (
              filteredEmployees.map((emp) => (
                <TableRow key={emp.id} className="hover:bg-muted/20">
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <Avatar className="h-8 w-8">
                        <AvatarImage src={emp.avatar_url || undefined} />
                        <AvatarFallback className="text-xs">
                          {emp.first_name?.[0]}{emp.last_name?.[0]}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-medium text-sm">{emp.first_name} {emp.last_name}</p>
                        <p className="text-xs text-muted-foreground">{emp.designation || emp.email}</p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className="capitalize">{emp.department}</Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {[...new Set(emp.techStack.map(ts => ts.category))].map(cat => (
                        <Badge key={cat} variant="outline" className="text-xs capitalize">
                          {cat}
                        </Badge>
                      ))}
                      {emp.techStack.length === 0 && (
                        <span className="text-sm text-muted-foreground">—</span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1 max-w-md">
                      {emp.allTechnologies.slice(0, 5).map((tech, i) => (
                        <Badge key={i} variant="secondary" className="text-xs">
                          {tech}
                        </Badge>
                      ))}
                      {emp.allTechnologies.length > 5 && (
                        <Badge variant="secondary" className="text-xs">
                          +{emp.allTechnologies.length - 5}
                        </Badge>
                      )}
                      {emp.allTechnologies.length === 0 && (
                        <span className="text-sm text-muted-foreground">No skills defined</span>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
