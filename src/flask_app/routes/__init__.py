# from flask import Blueprint
from flask_app.routes.home import home_bp
from flask_app.routes.dashboard import dashboard_bp
# from flask_app import app
# from flask import template_rendered


blueprints = [home_bp, dashboard_bp]


# @app.route("/<route_name>")
# def main(name):
#     return template_rendered("home.html", name=name)
