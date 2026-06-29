# LUXE — Luxury E-Commerce Platform

LUXE is a modern, full-stack enterprise e-commerce platform built for high-end luxury goods (watches, jewelry, leather, fragrances). 

It features a robust **Django backend** providing a RESTful API, coupled with a highly polished **Vanilla JavaScript Single-Page Application (SPA)** frontend that is served directly from Django templates.

## ✨ Features

- **Product Catalog:** Advanced filtering, search, and categorization of luxury products.
- **Authentication:** Secure JWT-based authentication with auto-refresh functionality.
- **Shopping Cart & Wishlist:** Seamless cart management, quick-add functionality, and wishlist tracking.
- **Order Management:** Checkout flows, coupon application, and order tracking.
- **Real-Time Notifications:** Live updates via WebSockets using Django Channels.
- **Admin Dashboard:** Specialized dashboard for store administrators to track analytics, revenue, and inventory.
- **Premium UI/UX:** Glassmorphism, micro-animations, 3D elements (Three.js), and responsive TailwindCSS styling.

## 🛠️ Tech Stack

- **Backend:** Django 6, Django REST Framework (DRF), SimpleJWT
- **Database:** SQLite (Local) / PostgreSQL (Production)
- **Real-Time:** Django Channels, Daphne/Uvicorn, WebSockets
- **Frontend:** Vanilla JavaScript (ES6+), HTML5, CSS3, TailwindCSS (via CDN)
- **Deployment:** Pre-configured for one-click deployment on **Render** (via `render.yaml`)

## 🚀 Local Development Setup

Follow these steps to run the project locally on your machine:

1. **Navigate to the project directory:**
   ```bash
   cd d:/luxe/backend
   ```

2. **Create and activate a virtual environment:**
   ```bash
   python -m venv venv
   # On Windows:
   venv\Scripts\activate
   # On macOS/Linux:
   source venv/bin/activate
   ```

3. **Install dependencies:**
   ```bash
   pip install -r requirements.txt
   ```

4. **Apply database migrations:**
   ```bash
   python manage.py migrate
   ```

5. **Run the development server:**
   ```bash
   python manage.py runserver
   ```
   The app will be available at `http://localhost:8000`or`http://127.0.0.1:8000`.

*(Optional) Create a superuser to access the Django admin panel:*
```bash
python manage.py createsuperuser
```
