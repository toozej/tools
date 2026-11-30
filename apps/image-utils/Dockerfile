# Simple static file copy for pure HTML/CSS/JS sites
FROM busybox:latest

WORKDIR /app

RUN mkdir -p /app/out

# Include the license with the static files.
COPY LICENSE index.html image-utils.js style.css /app/out/
COPY tools/ /app/out/tools/

# The container will exit after copying files to the volume mount
