export interface InputStudent {
  id: string;
  name: string;
  specialization: string;
}

export interface InputWard {
  id: string;
  name: string;
  capacity: number; // Max concurrent students
  requiredSpecialization?: string;
}

export interface PostingAssignment {
  studentId: string;
  wardId: string;
  monthIndex: number; // 0 (July) to 11 (June)
}

export class RotationSchedulerSolver {
  private students: InputStudent[];
  private wards: InputWard[];
  private monthsCount = 12; // M.Sc. Nursing 1-year rotation term
  
  constructor(students: InputStudent[], wards: InputWard[]) {
    this.students = students;
    this.wards = wards;
  }

  /**
   * Generates a conflict-free, constraint-satisfying rotation schedule.
   * Returns empty list if no valid allocation satisfies constraints.
   */
  public solve(): PostingAssignment[] {
    const assignments: PostingAssignment[] = [];
    
    // Initialize student-ward history track maps
    const studentHistory = new Map<string, Set<string>>();
    this.students.forEach(s => studentHistory.set(s.id, new Set<string>()));
    
    // Track ward occupancy metrics per month index
    // Key: "wardId_monthIndex", Value: count
    const wardOccupancy = new Map<string, number>();

    if (this.backtrack(0, 0, assignments, studentHistory, wardOccupancy)) {
      return assignments;
    }
    
    // Fallback: Constraints unsatisfiable
    return [];
  }

  /**
   * Backtracking Search Algorithm to locate valid scheduling states.
   */
  private backtrack(
    studentIdx: number,
    monthIdx: number,
    assignments: PostingAssignment[],
    studentHistory: Map<string, Set<string>>,
    wardOccupancy: Map<string, number>
  ): boolean {
    // Base Case: All students assigned for all 12 months
    if (studentIdx >= this.students.length) {
      studentIdx = 0;
      monthIdx++;
    }
    
    if (monthIdx >= this.monthsCount) {
      return true; // Search succeeds
    }

    const student = this.students[studentIdx];

    // Shuffle wards to ensure schedule variety on regeneration
    const shuffledWards = [...this.wards].sort(() => Math.random() - 0.5);

    for (const ward of shuffledWards) {
      if (this.isValidAssignment(student, ward, monthIdx, studentHistory, wardOccupancy)) {
        // Apply assignment state
        assignments.push({ studentId: student.id, wardId: ward.id, monthIndex: monthIdx });
        studentHistory.get(student.id)?.add(ward.id);
        const occKey = `${ward.id}_${monthIdx}`;
        wardOccupancy.set(occKey, (wardOccupancy.get(occKey) || 0) + 1);

        // Advance search to next student
        if (this.backtrack(studentIdx + 1, monthIdx, assignments, studentHistory, wardOccupancy)) {
          return true;
        }

        // Backtrack state changes
        assignments.pop();
        studentHistory.get(student.id)?.delete(ward.id);
        wardOccupancy.set(occKey, (wardOccupancy.get(occKey) || 1) - 1);
      }
    }

    return false; // Backtrack trigger
  }

  /**
   * Evaluates if assigning a student to a ward violates scheduling rules.
   */
  private isValidAssignment(
    student: InputStudent,
    ward: InputWard,
    monthIdx: number,
    studentHistory: Map<string, Set<string>>,
    wardOccupancy: Map<string, number>
  ): boolean {
    // 1. Capacity Constraint: Ensure ward occupancy is below capacity limit
    const occKey = `${ward.id}_${monthIdx}`;
    const currentOccupancy = wardOccupancy.get(occKey) || 0;
    if (currentOccupancy >= ward.capacity) {
      return false;
    }

    // 2. Specialization Constraint: Certain wards require matching student specializations
    if (ward.requiredSpecialization && student.specialization !== ward.requiredSpecialization) {
      return false;
    }

    // 3. Repeat Constraint: Students cannot repeat the same clinical ward in a year
    const history = studentHistory.get(student.id);
    if (history && history.has(ward.id)) {
      return false;
    }

    return true;
  }
}
