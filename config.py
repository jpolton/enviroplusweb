# -*- coding: utf-8 -*-

"""
Project: Enviro Plus Web
Description: Web interface for Enviro and Enviro+ sensor board plugged into a Raspberry Pi
Author: i.j
Version: 5.1.0
URL: https://gitlab.com/idotj/enviroplusweb
License: GNU
"""

try:
    import config_keys # Load secret keys
except:
    printf('Need a OWM API Key')

# Check the documentation to learn more about each setting and available parameters
class Config:
    HOST = "RPi1bplus.local"
    HOST_PORT = 8080
    LANGUAGE_DEFAULT = "en"
    LCD_SCREEN_ENABLED = True
    FAN_GPIO_ENABLED = False
    FAN_GPIO_PIN = 4
    SYSTEM_UNITS = "metric"
    TEMP_CPU_COMPENSATION = True
    TEMP_COMPENSATION_FACTOR = 1.00
    HUMI_COMPENSATION_FACTOR = 1.70
    PRES_COMPENSATION_FACTOR = 1.00
    GAS_SENSOR = True
    PARTICULATE_SENSOR = False
    BROWSER_UPDATES_WHILE_ACTIVE = True
    REBOOT_BUTTON_ENABLED = True
    SHUTDOWN_BUTTON_ENABLED = True
    OPENWEATHER_ENABLED = True	
    LOCATION_LATITUDE = "52.18"
    LOCATION_LONGITUDE = "-2.88"
    OPENWEATHER_API_KEY = config_keys.OWM_KEY 
    OPENWEATHER_API_URL = "https://api.openweathermap.org/data/2.5/weather"
    OPENWEATHER_CALL_INTERVAL = 600
    DEBUG_LOGGING_ENABLED = False
