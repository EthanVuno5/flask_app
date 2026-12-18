from flask import Blueprint, render_template

dashboard_bp = Blueprint("dashboard", __name__, template_folder="../templates")


@dashboard_bp.route("/dashboard")
def dashboard():
    dashboard = ["Global", "Local", "Vietnam"]
    return render_template("dashboard.html", dashboard=dashboard)
