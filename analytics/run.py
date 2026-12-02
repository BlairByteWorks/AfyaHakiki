"""Start the AfyaHakiki analytics service:  python run.py"""
import logging

from afya_analytics import config
from afya_analytics.app import create_app
from afya_analytics.db import ping

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")

if __name__ == "__main__":
    config.check()
    app = create_app()
    print("Database:", "connected" if ping() else "NOT CONNECTED (check MONGODB_URI and Atlas Network Access)")
    print(f"AfyaHakiki analytics service listening on http://localhost:{config.PORT}")
    try:
        from waitress import serve

        serve(app, host="127.0.0.1", port=config.PORT)
    except ImportError:
        app.run(host="127.0.0.1", port=config.PORT)
