import { GraphQLError } from 'graphql';
import { grpc } from '../shared/grpc.js';

const errorCodes = new Map([
  [grpc.status.INVALID_ARGUMENT, 'BAD_USER_INPUT'],
  [grpc.status.NOT_FOUND, 'NOT_FOUND'],
  [grpc.status.ALREADY_EXISTS, 'CONFLICT'],
  [grpc.status.FAILED_PRECONDITION, 'FAILED_PRECONDITION'],
  [grpc.status.UNAVAILABLE, 'SERVICE_UNAVAILABLE'],
  [grpc.status.DEADLINE_EXCEEDED, 'SERVICE_TIMEOUT']
]);

function call(client, method, request) {
  return new Promise((resolve, reject) => {
    client[method](request, { deadline: Date.now() + 5000 }, (err, response) =>
      err ? reject(err) : resolve(response));
  });
}
async function invoke(client, method, request, missingAsNull = false) {
  try {
    return await call(client, method, request);
  } catch (err) {
    if (missingAsNull && err.code === grpc.status.NOT_FOUND) return null;
    const code = errorCodes.get(err.code) || 'INTERNAL_SERVER_ERROR';
    const message = code === 'SERVICE_UNAVAILABLE' ? 'Service unavailable'
      : code === 'SERVICE_TIMEOUT' ? 'Service request timed out'
      : code === 'INTERNAL_SERVER_ERROR' ? 'Internal service error'
      : err.details || code;
    throw new GraphQLError(message, { extensions: { code } });
  }
}

export function createResolvers(studentClient, courseClient) {
  const student = (method, request, nullable = false) => invoke(studentClient, method, request, nullable);
  const course = (method, request, nullable = false) => invoke(courseClient, method, request, nullable);
  const getStudent = async id => (await student('getStudent', { id }, true))?.student ?? null;
  const getCourse = async id => (await course('getCourse', { id }, true))?.course ?? null;
  const byStudent = async id => (await course('getEnrollmentsByStudent', { id })).enrollments;
  return {
    Query: {
      students: async () => (await student('listStudents', {})).students,
      student: (_, { id }) => getStudent(id),
      courses: async () => (await course('listCourses', {})).courses,
      course: (_, { id }) => getCourse(id),
      enrollments: (_, { studentId }) => byStudent(studentId)
    },
    Mutation: {
      createStudent: async (_, { input }) => (await student('createStudent', input)).student,
      updateStudent: async (_, { input }) => (await student('updateStudent', input)).student,
      deleteStudent: async (_, { id }) => {
        // Avoid orphaning registrations during normal Gateway usage.
        if ((await byStudent(id)).length) {
          throw new GraphQLError('Unenroll student from all courses before deleting', { extensions: { code: 'FAILED_PRECONDITION' } });
        }
        return (await student('deleteStudent', { id })).deleted;
      },
      createCourse: async (_, { input }) => (await course('createCourse', input)).course,
      updateCourse: async (_, { input }) => (await course('updateCourse', input)).course,
      deleteCourse: async (_, { id }) => (await course('deleteCourse', { id })).deleted,
      enrollStudent: async (_, { input }) => (await course('enrollStudent', input)).enrollment,
      unenrollStudent: async (_, { input }) => (await course('unenrollStudent', input)).deleted
    },
    Student: {
      courses: async ({ id }) => Promise.all((await byStudent(id)).map(async ({ courseId }) => {
        const result = await course('getCourse', { id: courseId });
        return result.course;
      }))
    },
    Course: {
      students: async ({ id }) => Promise.all((await course('getEnrollmentsByCourse', { id })).enrollments.map(e => getStudent(e.studentId)))
    },
    Enrollment: {
      student: ({ studentId }) => getStudent(studentId),
      course: ({ courseId }) => getCourse(courseId)
    }
  };
}
