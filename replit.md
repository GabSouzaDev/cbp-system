# Overview

This is a full-stack TypeScript application built with React and Express, featuring a financial contract calculator. The application analyzes loan contracts, calculates effective interest rates, and provides insights about potentially abusive lending practices. It uses shadcn/ui components for the frontend interface and includes comprehensive financial calculation tools with data visualization capabilities.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture
- **React 18** with TypeScript for the user interface
- **Vite** as the build tool and development server
- **shadcn/ui** component library built on Radix UI primitives
- **Tailwind CSS** for styling with a custom design system
- **TanStack Query** for state management and data fetching
- **Recharts** for financial data visualization
- **React Router** for client-side routing

## Backend Architecture
- **Express.js** server with TypeScript
- **In-memory storage** using a custom storage interface (MemStorage class)
- RESTful API structure with `/api` prefix
- Middleware for request logging and error handling
- Development hot reloading with Vite integration

## Database Layer
- **Drizzle ORM** configured for PostgreSQL
- **Neon Database** serverless PostgreSQL for production
- Migration system with schema definitions in `/shared/schema.ts`
- User authentication schema with username/password fields

## Development Tooling
- **ESBuild** for production builds
- **PostCSS** with Autoprefixer for CSS processing
- **TypeScript** with strict mode enabled
- Path aliases for clean imports (`@/`, `@shared/`)

## Project Structure
- `/client` - React frontend application
- `/server` - Express.js backend API
- `/shared` - Shared TypeScript types and database schema
- Component-based architecture with reusable UI components
- Separation of concerns between business logic and presentation

# External Dependencies

## Database Services
- **Neon Database** - Serverless PostgreSQL database hosting
- **Drizzle Kit** - Database migration and schema management tool

## UI and Styling
- **Radix UI** - Headless component primitives for accessibility
- **Tailwind CSS** - Utility-first CSS framework
- **Lucide React** - Icon library for UI elements

## Development Tools
- **Replit** - Development environment with live reload capabilities
- **Vite** - Fast development server and build tool
- **TypeScript** - Static type checking and enhanced developer experience

## Data Visualization
- **Recharts** - Chart library for financial data visualization
- **Embla Carousel** - Carousel component for UI interactions

## Form Handling
- **React Hook Form** - Form validation and state management
- **Zod** - Runtime type validation for form schemas

The application is designed to be easily deployable on cloud platforms with minimal configuration, using environment variables for database connections and other external service integrations.