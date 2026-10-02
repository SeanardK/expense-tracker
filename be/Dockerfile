FROM python:3.12-slim
WORKDIR /app
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
COPY requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt
COPY app ./app
COPY migrations ./migrations
COPY wsgi.py ./
RUN useradd --system --create-home --uid 10001 api
USER api
EXPOSE 5000
HEALTHCHECK --interval=10s --timeout=3s --start-period=20s CMD python -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:5000/api/health', timeout=2)"
CMD ["sh", "-c", "python -m app.shared.startup && exec gunicorn --bind 0.0.0.0:5000 --workers 1 --threads 8 --timeout 30 wsgi:app"]
