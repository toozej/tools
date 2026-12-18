FROM golang:1.27.5-trixie AS builder

WORKDIR /build

COPY go.mod go.sum ./
RUN go mod download

COPY cmd ./cmd
RUN CGO_ENABLED=0 GOOS=linux go build -trimpath -ldflags="-s -w" -o /tfgr ./cmd/tfgr

FROM debian:trixie-slim AS security

RUN apt-get update \
    && apt-get upgrade -y --with-new-pkgs --no-install-recommends \
    && apt-get install -y --no-install-recommends ca-certificates curl zlib1g \
    && rm -rf /var/lib/apt/lists/*

RUN useradd --system --uid 10001 --create-home tfgr

COPY --from=builder /tfgr /usr/local/bin/tfgr

USER tfgr
EXPOSE 3000

ENTRYPOINT ["/usr/local/bin/tfgr"]
CMD ["-listen", ":3000", "-open=false"]
