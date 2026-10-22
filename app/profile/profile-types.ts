export type StudentProfileData = {
  userId: string;
  fullName: string;
  email: string;
  studentId: string;
  faculty: string;
  year: string;
  gender: string;
};

export function displayValue(value: string) {
  return value.trim() || "—";
}
