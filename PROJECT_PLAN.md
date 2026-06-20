# Agile Project Plan — Grant Management Portal

## Epic 1: User Authentication

**User Story 1:** As a new user, I want to register using my email and password so that I can access the system as a Grantee.
* **Acceptance Criteria:**
  - POST /api/auth/register endpoint exists and accepts `{ name, email, password }`.
  - User receives the default GRANTEE role upon registration.
  - Passwords are securely encrypted using bcrypt before storage.
  - The response returns user data (id, name, email) without exposing the password hash.

**User Story 2:** As a returning user, I want to log in using Google OAuth 2.0 so that I don't have to remember another password.
* **Acceptance Criteria:**
  - GET /api/auth/google endpoint redirects the user to Google's authorization URL.
  - GET /api/auth/google/callback processes the authorization code, creates a new user if one doesn't exist, and assigns the GRANTEE role.
  - A valid JWT containing the user's ID and roles is returned upon successful authentication.

**User Story 3:** As a returning user, I want to log in with my email and password so that I can receive a token to access protected resources.
* **Acceptance Criteria:**
  - POST /api/auth/login endpoint exists and accepts `{ email, password }`.
  - Upon successful authentication, an `accessToken` (JWT) is returned.
  - Invalid credentials result in a 401 Unauthorized response.

## Epic 2: Grant Management

**User Story 1:** As a Grantor, I want to create a new grant so that grantees can discover and apply for funding opportunities.
* **Acceptance Criteria:**
  - POST /api/grants endpoint creates a grant with title, description, and amount.
  - Only users with the GRANTOR role can access this endpoint.
  - The created grant is automatically linked to the logged-in Grantor's user ID.

**User Story 2:** As a Grantor, I want to update my grant's details so that I can correct mistakes or add new information.
* **Acceptance Criteria:**
  - PUT /api/grants/:id updates the grant's title, description, or amount.
  - Only the Grantor who originally created the grant can update it; others receive a 403 Forbidden.
  - The endpoint validates input and returns the updated grant object.

**User Story 3:** As a Grantor or Admin, I want to delete a grant so that outdated or invalid opportunities are removed from the platform.
* **Acceptance Criteria:**
  - DELETE /api/grants/:id removes the grant from the database.
  - Only the grant creator (GRANTOR) or an ADMIN can delete it.
  - Unauthorized users receive a 403 Forbidden response.

## Epic 3: Application Submission

**User Story 1:** As a Grantee, I want to apply for a grant by submitting a proposal so that I can be considered for funding.
* **Acceptance Criteria:**
  - POST /api/grants/:grantId/apply endpoint accepts `{ proposal }` and creates an application.
  - Only users with the GRANTEE role can submit applications.
  - The application status defaults to "submitted".
  - Duplicate applications from the same user for the same grant are prevented with an appropriate error.

**User Story 2:** As a Grantor, I want to view all applications submitted for my grant so that I can review and evaluate candidates.
* **Acceptance Criteria:**
  - GET /api/grants/:grantId/applications returns a list of applications for the specified grant.
  - Only the Grantor who owns the grant can access this endpoint; others receive 403 Forbidden.
  - Each application includes the grantee's name and email for contact purposes.

## Epic 4: Administration

**User Story 1:** As an Admin, I want to assign the GRANTOR role to a registered user so that they can begin creating and managing grants.
* **Acceptance Criteria:**
  - POST /api/users/:userId/roles endpoint accepts `{ roleName }` and assigns the role.
  - Only users with the ADMIN role can access this endpoint.
  - The endpoint validates the role name against valid options (ADMIN, GRANTOR, GRANTEE).
  - A success response returns the updated user object with their new roles.

**User Story 2:** As an Admin, I want to delete any inappropriate or expired grant so that the platform maintains quality and relevance.
* **Acceptance Criteria:**
  - DELETE /api/grants/:id allows an ADMIN to remove any grant regardless of ownership.
  - The endpoint returns a success message confirming deletion.
  - Non-admin, non-owner users are denied access with a 403 Forbidden response.
