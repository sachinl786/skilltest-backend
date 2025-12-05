export const typeDefs = `#graphql
  enum Role {
    ADMIN
    EMPLOYEE
  }

  enum SortOrder {
    ASC
    DESC
  }

  enum EmployeeSortField {
    NAME
    AGE
    ATTENDANCE
    STATUS
    CLASS
  }

  type AttendancePoint {
    month: String!
    percentage: Float!
  }

  type Employee {
    id: ID!
    name: String!
    age: Int!
    class: String!
    subjects: [String!]!
    attendance: Float!
    attendanceHistory: [AttendancePoint!]!
    roleTitle: String!
    email: String!
    location: String!
    status: String!
    avatar: String
    tags: [String!]!
    projects: [String!]!
    bio: String!
    flagged: Boolean
  }

  type PageInfo {
    page: Int!
    pageSize: Int!
    hasNextPage: Boolean!
    hasPreviousPage: Boolean!
    totalPages: Int!
  }

  type EmployeeConnection {
    nodes: [Employee!]!
    totalCount: Int!
    pageInfo: PageInfo!
  }

  input PaginationInput {
    page: Int = 1
    pageSize: Int = 10
  }

  input EmployeeFilter {
    search: String
    class: String
    status: String
    minAttendance: Float
    maxAttendance: Float
  }

  input EmployeeSort {
    field: EmployeeSortField!
    order: SortOrder!
  }

  input EmployeeInput {
    id: ID
    name: String!
    age: Int!
    class: String!
    subjects: [String!]!
    attendance: Float!
    roleTitle: String!
    email: String!
    location: String!
    status: String!
    avatar: String
    tags: [String!]!
    projects: [String!]!
    bio: String!
    flagged: Boolean
  }

  type UserInfo {
    id: ID!
    username: String!
    name: String!
    role: Role!
  }

  type AuthPayload {
    token: String!
    user: UserInfo!
  }

  type Query {
    employees(
      filter: EmployeeFilter
      pagination: PaginationInput
      sort: EmployeeSort
    ): EmployeeConnection!
    employee(id: ID!): Employee
  }

  type Mutation {
    addEmployee(input: EmployeeInput!): Employee!
    updateEmployee(id: ID!, input: EmployeeInput!): Employee!
    deleteEmployee(id: ID!): Boolean!
    login(username: String!, password: String!): AuthPayload!
    flagEmployee(id: ID!, flagged: Boolean!): Employee!
  }
`;

