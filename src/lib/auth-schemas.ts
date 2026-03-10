import { z } from "zod";

// Personal Information Base Schema (without refinement)
const personalInfoBaseSchema = z.object({
  firstName: z.string().min(2, "First name must be at least 2 characters").max(50).regex(/^[a-zA-Z\s]+$/, "Name can only contain letters and spaces"),
  lastName: z.string().min(2, "Last name must be at least 2 characters").max(50).regex(/^[a-zA-Z\s]+$/, "Name can only contain letters and spaces"),
  email: z.string().email("Please enter a valid email address"),
  password: z.string()
    .min(8, "Password must be at least 8 characters")
    .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
    .regex(/[a-z]/, "Password must contain at least one lowercase letter")
    .regex(/[0-9]/, "Password must contain at least one number")
    .regex(/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/, "Password must contain at least one special character"),
  confirmPassword: z.string(),
  phone: z.string().min(10, "Please enter a valid phone number").max(20).regex(/^\+?[0-9\s]+$/, "Phone number can only contain digits, spaces and +"),
});

// Personal Information Schema with password confirmation check
export const personalInfoSchema = personalInfoBaseSchema.refine(
  (data) => data.password === data.confirmPassword,
  {
    message: "Passwords don't match",
    path: ["confirmPassword"],
  }
);

// Company Information Schema
export const companyInfoSchema = z.object({
  companyName: z.string().min(2, "Company name must be at least 2 characters").max(100),
  industry: z.string().min(1, "Please select an industry"),
  companySize: z.string().min(1, "Please select company size"),
  timezone: z.string().min(1, "Please select a timezone"),
  country: z.string().min(1, "Please select a country"),
  address: z.string().max(200, "Address must be under 200 characters").optional(),
});

// Complete Signup Schema (combines both without confirmPassword)
export const signupSchema = personalInfoBaseSchema.omit({ confirmPassword: true }).merge(companyInfoSchema);

export type PersonalInfoFormData = z.infer<typeof personalInfoSchema>;
export type CompanyInfoFormData = z.infer<typeof companyInfoSchema>;
export type SignupFormData = z.infer<typeof signupSchema>;

// Login Schema
export const loginSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
  password: z.string().min(1, "Password is required"),
  rememberMe: z.boolean().optional(),
});

export type LoginFormData = z.infer<typeof loginSchema>;
