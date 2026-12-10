import { students, generateId } from "../data/studentData.js";

export function getStudents(req, res) {
  const { course } = req.query;

  if (course) {
    const filtered = students.find(
      (s) => s.course.toLowerCase() === course.toLowerCase(),
    );
    return res.json(filtered);
  }
  res.json(students);
}

export function getStudentsById(req, res) {
  const id = Number(req.params.id);
  const student = students.find((s) => s.id === id);

  if (!student) {
    return res.status(404).json({ message: "Student not found" });
  }

  res.json(student);
}

export function createStudent(req, res) {
  const { name, course } = req.body;
  if (!name || !course) {
    return res.status(400).json({ message: "Name and course are required" });
  }
  const newStudent = { id: generateId(), name, course };
  students.push(newStudent);
  res.status(201).json(newStudent);
}

export function updateStudent(req,res) {
  const id = Number(req.params.id);
  const { name, course } = req.body;

  const student = students.find((s) => s.id === id);

  if (!student) {
    return res.status(404).json({ message: "Not found" });
  }

  if (!name || !course) {
    return res.status(400).json({ message: "invalid entriers" });
  }

  student.name = name;
  student.course = course;

  res.json(student);
}

export function deleteStudents(req,res) {
  const id = Number(req.params.id);
  const index = students.findIndex((s) => s.id === id);

  if (index === -1) {
    return res.status(404).json({ message: "Student not found" });
  }
  const removed = students.splice(index, 1)[0];
  res.json({ message: "Student deleted", student: removed });
}
