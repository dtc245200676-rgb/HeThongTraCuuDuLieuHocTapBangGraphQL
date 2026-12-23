export const typeDefs = `#graphql
  type Student { id: ID!, name: String!, email: String!, courses: [Course!]! }
  type Course { id: ID!, title: String!, credits: Int!, students: [Student]! }
  type Enrollment { studentId: ID!, courseId: ID!, student: Student, course: Course }
  input StudentInput { id: ID!, name: String!, email: String! }
  input CourseInput { id: ID!, title: String!, credits: Int! }
  input EnrollmentInput { studentId: ID!, courseId: ID! }
  type Query {
    students: [Student!]!
    student(id: ID!): Student
    courses: [Course!]!
    course(id: ID!): Course
    enrollments(studentId: ID!): [Enrollment!]!
  }
  type Mutation {
    createStudent(input: StudentInput!): Student!
    updateStudent(input: StudentInput!): Student!
    deleteStudent(id: ID!): Boolean!
    createCourse(input: CourseInput!): Course!
    updateCourse(input: CourseInput!): Course!
    deleteCourse(id: ID!): Boolean!
    enrollStudent(input: EnrollmentInput!): Enrollment!
    unenrollStudent(input: EnrollmentInput!): Boolean!
  }
`;
