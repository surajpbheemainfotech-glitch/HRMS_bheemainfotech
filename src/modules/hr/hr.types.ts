export type EmployeeData = {
    first_name: string;
    last_name: string;
    email: string;
    phone: string;
    password: string;
    hire_date: string;
    employee_type: 'EMPLOYEE' | 'INTERN';
    job_title: string;
    department_id: string;
    salary: number;
    date_of_birth: string;
    profile_image: string;
    profile_public_key: string;
    stipend?: number;
    internship_type?: 'PAID' | 'UNPAID';
};

export type UpdateData = { 
    email: string;
    profile_image: string;
    profile_public_key : string;
    job_title: string;
    department_id: string;
    department?:string;
    salary?: number;
};

export interface UpdateLeaveStatusProps {
  userId: number;
  leaveId: number;
  status: "approved" | "rejected";
}