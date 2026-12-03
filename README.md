# CommunityHub

A collaborative community platform built with **React, Vite and JavaScript** as part of the IYF Weekend Academy Season 12.

## Team

| Role | Member | GitHub |
|---|---|---|
| Team Lead | Stacy J Otieno | [@Stacy-JOtieno](https://github.com/Stacy-JOtieno) |
| Member | Carlos Adenge | [@carlosadenge](https://github.com/carlosadenge) |
| Member | Stephen Muchemi | [@stephenmuchemi091-dot](https://github.com/stephenmuchemi091-dot) |
| Member | Belinda May | [@Belinda-May](https://github.com/Belinda-May) |
| Member | Josphine Moraa | [@JosphineMoraa](https://github.com/JosphineMoraa) |
| Member | Antony Shisia | [@antonyshisia](https://github.com/antonyshisia) |

## About

CommunityHub is a platform for community members to explore and interact with posts.

### Features

- Home, Posts, Post Detail, Create Post and About pages.
- Community post browsing and category filtering.
- Post search.
- Post creation.
- Individual post views.
- Like interactions.
- Loading and error states for data fetching.
- Responsive styling.

## Tech Stack

- **Frontend:** React
- **Build Tool:** Vite
- **Routing:** React Router
- **Styling:** CSS
- **Testing:** Vitest 
- **Version Control:** Git and GitHub

## Getting Started

### Prerequisites

- Node.js (v18 or later)
- npm

### Installation

Clone the repository:

```bash
git clone https://github.com/Stacy-JOtieno/iyf-s12-communityhub-team-Stacy-JOtieno.git
```

Navigate into the frontend directory:

```bash
cd iyf-s12-communityhub-team-Stacy-JOtieno/frontend
```

Install dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

Open the local URL provided by Vite in your browser.

## Testing

Run the frontend tests using:

```bash
npm test
```

## SQL vs NoSQL

Choose SQL when data is structured, relationships and constraints matter, and queries need reliable joins or transactions. Choose NoSQL when a document-oriented model fits better or data shapes change frequently; the SQLite exercise is in [sql-fundamentals.sql](backend/exercises/stephenmuchemi091-dot/sql-fundamentals.sql).

## Accessibility

### Lighthouse Accessibility Audit

| Audit | Device | Accessibility Score |
|---|---|---:|
| Baseline audit | Desktop | 96% |

The desktop baseline was recorded using Chrome Lighthouse. Further audits can be documented here as accessibility improvements are made.

## Contribution Guidelines

# Start the development server
npm run dev
```

## Week 9 accessibility audit

Antony Shisia ran Chrome Lighthouse on the production preview of the CommunityHub frontend (`npm run build`, then `npm run preview` at http://127.0.0.1:4173). Only the Accessibility category was scored.

| Run | Score | What Lighthouse reported |
| --- | --- | --- |
| Before the task 18.4 fixes | 93 | Post metadata contrast was 3.99:1 (`#777f95` on `#ffffff`; 4.5:1 required). The sidebar heading jumped from `h1` to `h3`. |
| After the task 18.4 fixes | 100 | Those two audits passed. |

Fixes in this change:

- Post metadata and footer text use `#3e465c` on white so the contrast clears AA.
- The sidebar heading is an `h2`, so the heading order follows the page `h1`.
- The search field has a visible label, not only an accessible name.
- Header and sidebar links point at real sections (`#main`, `#feed`, `#about`) instead of `href="#"`.
- A skip link and `:focus-visible` outlines keep keyboard use visible.
- The document title is CommunityHub.

The routed multi-page app is on the Week 9 mini-project branch. This score is for the shared frontend shell that this branch changes.
## Week 11 – Lesson 21: Relational Databases with SQLite

### Task 21.5 – SQL Exercise

This exercise demonstrates how relational databases work using SQLite.

**1. Creating the posts table**

Created a `posts` table with the following columns:
- `id` – Primary key.
- `author` – Post author, required.
- `title` – Post title, required.
- `likes` – Number of likes, default value is 0.

**2. Database validation**

- Tested the `NOT NULL` constraint to prevent posts without titles.
- Tested the `DEFAULT 0` constraint by inserting a post without specifying likes.
- SQLite automatically assigned 0 likes.

**3. SQL queries**

- Retrieved all posts ordered by likes in descending order.
- Retrieved posts belonging to a specific author.
- Counted the number of posts for each author using `GROUP BY`.

**4. Users table and JOIN**

Created a `users` table with a unique username and email address. Added a `user_id` column to posts and used an SQL JOIN to retrieve post titles together with user email addresses.

**5. ORM/ODM concepts**

Four jobs of an ORM/ODM include:
1. Schema management.
2. Validation.
3. Casting and default values.
4. Mapping between application objects and database records.

**Why choose SQL?**

I would choose SQL when working with structured data that has relationships between tables. SQL provides constraints such as NOT NULL and DEFAULT to protect data directly in the database. JOINs make it easier to retrieve related information from different tables, such as posts and users.