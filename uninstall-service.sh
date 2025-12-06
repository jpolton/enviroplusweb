#!/bin/bash
set -e

USER=$(whoami)
SERVICE_FILE="enviroplusweb.service"
SERVICE_PATH="/etc/systemd/system/$SERVICE_FILE"

echo "Uninstalling Enviro Plus Web service for user: $USER"
echo

if systemctl is-active --quiet "$SERVICE_FILE"; then
    echo "Stopping $SERVICE_FILE..."
    sudo systemctl stop "$SERVICE_FILE"
else
    echo "Service $SERVICE_FILE is not running."
fi

if systemctl is-enabled --quiet "$SERVICE_FILE"; then
    echo "Disabling $SERVICE_FILE..."
    sudo systemctl disable "$SERVICE_FILE"
else
    echo "Service $SERVICE_FILE is not enabled."
fi

if [ -f "$SERVICE_PATH" ]; then
    echo "Removing $SERVICE_PATH..."
    sudo rm -f "$SERVICE_PATH"
else
    echo "Service file $SERVICE_PATH does not exist."
fi

echo
echo "Reloading systemd daemon..."
sudo systemctl daemon-reload

echo
echo "Enviro Plus Web service uninstalled successfully"
echo
