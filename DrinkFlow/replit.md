# Coffee Shop Management System

## Overview

This is a full-stack web application for managing a coffee shop's ordering system. The application provides three main interfaces: a customer ordering interface with cart-based ordering, a barista dashboard for managing orders, and an admin panel for configuring prices and settings. The system supports real-time order tracking, customizable drink pricing, payment QR code integration, Excel export functionality for completed orders, and comprehensive order management workflow from placement to completion.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

The frontend is built using React with TypeScript, utilizing a modern component-based architecture:

- **Framework**: React 18 with TypeScript for type safety
- **State Management**: TanStack Query (React Query) for server state management and caching
- **UI Components**: Radix UI primitives with shadcn/ui component library for consistent design
- **Styling**: Tailwind CSS with CSS variables for theming support
- **Routing**: Single-page application with tab-based navigation (no traditional routing)
- **Build Tool**: Vite for fast development and optimized production builds

The application follows a clean component structure with shared UI components, custom hooks for reusable logic, and a centralized API layer for data fetching.

### Backend Architecture

The backend uses Node.js with Express in a REST API pattern:

- **Runtime**: Node.js with ES modules
- **Framework**: Express.js for HTTP server and API routing
- **Database**: PostgreSQL with Drizzle ORM for type-safe database operations
- **File Handling**: Multer middleware for image uploads (payment QR codes)
- **Session Management**: Built-in session handling for request logging
- **Development**: Hot module replacement with Vite integration during development

The server implements a clean separation between routing, business logic, and data storage layers.

### Data Storage Solutions

The application uses a hybrid storage approach:

- **Primary Database**: PostgreSQL via Neon Database serverless platform
- **ORM**: Drizzle ORM with Zod schema validation for type-safe database operations
- **Schema Management**: Drizzle Kit for migrations and schema management
- **Fallback Storage**: In-memory storage implementation for development/testing
- **File Storage**: Local filesystem storage for uploaded images (payment QR codes)

Database schema includes tables for orders, drink prices, and application settings with proper relationships and constraints.

### Authentication and Authorization

The application currently implements a simple session-based approach:

- **Session Management**: Express sessions with PostgreSQL session store
- **Access Control**: Role-based access through different application views (customer, barista, admin)
- **Security**: Basic input validation and file upload restrictions

### External Service Integrations

The system integrates with several external services and tools:

- **Database Hosting**: Neon Database for serverless PostgreSQL
- **Payment Integration**: QR code-based payment system (configurable)
- **Development Tools**: Replit-specific plugins for development environment
- **Build Pipeline**: ESBuild for production server bundling
- **Real-time Updates**: Polling-based updates for order status changes

The architecture supports easy extension for additional payment providers or external API integrations.

## Recent Changes

### January 2025 - Cart-Based Ordering System
- **Order Interface Redesign**: Replaced the quantity selection interface with a modern cart-based system
- **Individual Item Addition**: Users can now add drinks individually before placing the final order
- **Enhanced Cart Management**: Added quantity controls, item removal, and cart clearing functionality
- **Excel Export Feature**: Implemented comprehensive Excel export for completed orders with detailed order information
- **UI/UX Improvements**: Added visual feedback, cart badges, and improved order summary display

The new cart system allows customers to build their order gradually by adding individual drinks, adjusting quantities, and reviewing their complete order before placing it. This provides a more familiar e-commerce-like experience.

## External Dependencies

### Core Infrastructure
- **@neondatabase/serverless**: Serverless PostgreSQL connection for Neon Database
- **drizzle-orm** & **drizzle-kit**: Type-safe ORM and schema management
- **express**: Web application framework for Node.js
- **multer**: Middleware for handling file uploads

### Frontend Framework
- **react** & **react-dom**: Core React framework for UI
- **@vitejs/plugin-react**: Vite plugin for React support
- **@tanstack/react-query**: Data fetching and state management

### UI and Styling
- **@radix-ui/***: Comprehensive set of UI primitives for accessible components
- **tailwindcss**: Utility-first CSS framework
- **class-variance-authority**: Utility for creating variant-based component APIs
- **lucide-react**: Icon library for React

### Development Tools
- **typescript**: Static type checking
- **vite**: Build tool and development server
- **@replit/vite-plugin-***: Replit-specific development enhancements

### Validation and Utilities
- **zod**: Schema validation library
- **date-fns**: Date utility library
- **nanoid**: URL-safe unique ID generator