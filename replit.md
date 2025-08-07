# NextLevel Fitness Management Application

## Overview

This is a full-stack fitness management application built with Express.js and React that connects personal trainers with their clients. The system provides comprehensive workout and nutrition management, real-time communication, and progress tracking capabilities. Its core purpose is to streamline fitness coaching, enhance client engagement, and provide a robust platform for managing fitness journeys. The project aims to capture a significant market share in the personal fitness and wellness technology sector by offering a superior, integrated user experience for both trainers and clients.

## User Preferences

Preferred communication style: Simple, everyday language.
Deployment preference: Keep application hosted on Replit platform.

## System Architecture

### UI/UX Decisions
- **Frontend Framework**: React with TypeScript.
- **UI Library**: Radix UI components with Tailwind CSS for a modern, responsive design optimized for mobile-first interaction.
- **Visual Design**: Features professional gradients (emerald-to-teal, orange-to-pink, purple-to-teal), bold typography, and consistent iconography. Modals and cards are designed with backdrop blur effects, subtle shadows, and hover animations for an engaging user experience.
- **Dashboard & Navigation**: Unified design system across user and trainer interfaces with white backgrounds, subtle animations, and prominent, color-coded interactive elements (e.g., RGB animated center button).
- **Interactive Elements**: Enhanced buttons with gradient shadows, transform effects, and optimized touch responsiveness for mobile devices.

### Technical Implementations
- **Backend Framework**: Express.js with TypeScript for a robust API.
- **Database**: PostgreSQL with Drizzle ORM for relational data management and persistent storage.
- **Authentication**: Passport.js with local strategy and session-based authentication for secure user access and role-based control ("usuario" and "entrenador").
- **Real-time Communication**: WebSocket server (`ws` library) for instant messaging, live updates, and notifications.
- **File Uploads**: Multer for handling secure and efficient media uploads (images, videos) with local filesystem storage and `fluent-ffmpeg` for media processing.
- **State Management**: TanStack Query for server-side state synchronization, complemented by React hooks for local component state.
- **Routing**: Wouter for lightweight client-side routing.
- **Build Tool**: Vite for fast development and optimized production builds.
- **Data Validation**: Zod for robust schema validation across frontend and backend.

### Feature Specifications
- **User Management**: Role-based access control, secure authentication with `scrypt`, multi-step onboarding, and comprehensive user profile management.
- **Workout Management**: Exercise library with multimedia support, custom routine creation, assignment system with duration controls, and real-time workout progress tracking.
- **Nutrition Management**: Detailed meal plan creation (15-30 day cycles), day-by-day meal assignment with macro tracking, and completion tracking.
- **Communication System**: Real-time WebSocket chat with multimedia support, notifications, and online/offline status.
- **Progress Monitoring**: Tracking of body metrics (weight, body fat, muscle mass), measurements, and visual progress charts with `Chart.js`.
- **Payment System**: Integrated with Stripe for secure payment processing, membership activation, and real-time financial statistics for trainers. Supports dynamic plan selection and automatic membership expiration management.
- **Calendar & Assignment System**: Centralized calendar for routine and diet assignments, with automatic date recalculation based on plan duration and real-time updates. Intelligent meal timing and workout scheduling based on device time.
- **Data Integrity**: Automated media file cleanup, cascade deletions for exercises and users, and strict validation to prevent duplicate assignments.

### System Design Choices
- **Scalable Data Flow**: Clear authentication flow, detailed workout assignment flow, and robust communication flow ensuring data consistency and real-time updates across the application.
- **Modular Design**: Separation of concerns between frontend and backend, and within each layer (e.g., dedicated storage classes for memory and database).
- **Error Handling**: Comprehensive error handling and validation implemented throughout the application to ensure data integrity and a smooth user experience.
- **Performance Optimization**: Multer optimization for file uploads, efficient database queries, and real-time statistics calculations.

## External Dependencies

### Frontend
- **React Ecosystem**: `react`, `react-dom`, `wouter`
- **UI Components**: `radix-ui/react-components`, `tailwindcss`
- **State Management & Forms**: `@tanstack/react-query`, `react-hook-form`, `@hookform/resolvers/zod`
- **Charting**: `react-chartjs-2`, `chart.js`
- **Date Utilities**: `date-fns`
- **Validation**: `zod`

### Backend
- **Database & ORM**: `pg`, `drizzle-orm`, `@neondatabase/serverless`
- **Web Framework**: `express`
- **Authentication**: `passport`, `passport-local`, `express-session`, `connect-pg-simple`, `scrypt`
- **Real-time**: `ws`
- **File Uploads**: `multer`, `fluent-ffmpeg`
- **Validation**: `zod`
- **Payment Gateway**: `stripe`

### Development
- **Build Tools**: `vite`, `esbuild`
- **Language**: `typescript`, `tsx`