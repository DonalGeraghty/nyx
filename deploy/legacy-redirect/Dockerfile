FROM nginx:alpine

ARG LEGACY_APP
RUN case "$LEGACY_APP" in aether|minerva) ;; *) exit 1 ;; esac

COPY ${LEGACY_APP}.conf.template /etc/nginx/templates/default.conf.template
COPY --chmod=755 validate-origin.sh /docker-entrypoint.d/15-validate-origin.envsh
ENV NGINX_ENVSUBST_FILTER="^NYX_ORIGIN$"

EXPOSE 8080
