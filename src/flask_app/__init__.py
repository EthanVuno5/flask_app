from flask import Flask
from flask_app.routes import blueprints

app = Flask(__name__)

for blueprint in blueprints:
    app.register_blueprint(blueprint)


def main() -> None:
    app.run(debug=True)
