# Hospital Booking System

A full-stack hospital appointment booking system built with **Angular 15** (frontend) and **Spring Boot 3** with **Eureka Service Discovery** (backend).

## Project Structure

- `Server/` – Spring Boot Eureka Server (service registry)
- `bookingsystem/` – Spring Boot Appointment Booking API
- `appointment-frontend/appointment-mgmt-system/` – Angular frontend

## Prerequisites

- Java 17+
- Maven
- Node.js (18+ recommended) and npm

## How to Run

### 1) Start Eureka Server (port 8761)

`Server/src/main/java/com/Eureka/Server/EurekaServerApplication.java`

Open in Eclipse and run it as **Spring Boot App** (or **Java Application**).  
Then open: `http://localhost:8761`

### 2) Start Backend API (port 8080)

`bookingsystem/src/main/java/com/appointment/bookingsystem/AppointmentBookingSystemApplication.java`

Open in Eclipse and run it as **Spring Boot App** (or **Java Application**).

### 3) Start Frontend (port 4200)

`appointment-frontend/appointment-mgmt-system/`

In VS Code terminal:

```powershell
cd "appointment-frontend/appointment-mgmt-system"
npm install
npm start