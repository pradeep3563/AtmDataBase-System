# ATM Management System

A robust, full-stack ATM interface simulation built with Node.js, Express, and SQLite. This application provides a secure and persistent banking experience with real-world features like transaction tracking and PDF statement generation.

## Features

- **User Registration**: Create accounts with name, email, PIN, and initial deposit.
- **Secure Login**: Access account using auto-generated account number and 4-digit PIN.
- **Dashboard**: View account balance and recent activity.
- **Core Operations**:
  - **Deposit**: Add funds to your account.
  - **Withdraw**: Cash out with balance validation.
  - **Transfer**: Send money to other registered accounts.
- **Transaction History**: Real-time log of all account activities.
- **Reports**: Generate filtered financial reports by date and transaction type with CSV export.
- **Account Management**: Change PIN and close account functionality.
- **Visual Feedback**: Toast notifications for success/error states.

## Installation & Setup

This project is a static web application. You can run it directly or set up a local development environment.

### Option 1: Quick Start (No Installation)
Simply open the `index.html` file in your web browser.
- **Windows**: Double-click `index.html` or run `start index.html` in command prompt.
- **Mac**: Run `open index.html`.
- **Linux**: Run `xdg-open index.html`.

### Option 2: Developer Setup (Node.js)
To run the project with a local web server (recommended for development):

1.  **Install Dependencies**:
    ```bash
    npm install
    ```
    This will install all required packages listed in `package.json` (express, sqlite3, ejs, bcrypt, etc.).

3.  **Start the Server**:
    Run the application using Node.js:
    ```bash
    npm start
    ```
    This will launch the application at `http://localhost:3000` (or similar port).

## Resources & Dependencies

- **Google Fonts**: Uses the [Inter](https://fonts.google.com/specimen/Inter) font family (requires internet connection).
- **Icons**: Minimal SVG/Text icons used (no external icon library required).
- **Storage**: Uses browser `localStorage` (no database required).

## Usage Guide

1.  **Register**: Start by creating a new account. The system will assign you a unique **8-digit Account Number**.
2.  **Login**: Use the assigned Account Number and your 4-digit PIN.
3.  **Transact**: Use the dashboard buttons to perform deposits, withdrawals, or transfers.
    - *Note: To test transfers, open the app in a separate private window or browser to register a second account.*
4.  **Reports**: Scroll down to the Reports section to filter transactions and download data.

## Project Structure

```
atm_system/
├── index.html    # Main application structure and views
├── styles.css    # Styling, layout, and responsiveness
├── app.js        # Application logic, state management, and events
└── README.md     # Project documentation
```

## Technologies

- **HTML5**: Semantic structure.
- **CSS3**: Flexbox/Grid for layout, CSS variables for theming.
- **JavaScript (ES6+)**: Logic and DOM manipulation.
- **LocalStorage**: Client-side data persistence (clearing browser cache will reset data).
