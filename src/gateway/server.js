import { ApolloServer } from '@apollo/server';
import { startStandaloneServer } from '@apollo/server/standalone';
import { grpc, loadService } from '../shared/grpc.js';
import { typeDefs } from './schema.js';
import { createResolvers } from './resolvers.js';

const studentClient = new (loadService('student.proto').StudentService)(
  `127.0.0.1:${process.env.STUDENT_PORT || 50051}`, grpc.credentials.createInsecure());
const courseClient = new (loadService('course.proto').CourseService)(
  `127.0.0.1:${process.env.COURSE_PORT || 50052}`, grpc.credentials.createInsecure());
const server = new ApolloServer({
  typeDefs, resolvers: createResolvers(studentClient, courseClient),
  includeStacktraceInErrorResponses: false,
  plugins: [{ async serverWillStart() {
    return { async serverWillStop() { studentClient.close(); courseClient.close(); } };
  } }]
});
const port = Number(process.env.GRAPHQL_PORT || 4000);
const { url } = await startStandaloneServer(server, { listen: { port, host: '127.0.0.1' } });
console.log(`GraphQL API: ${url}graphql`);
