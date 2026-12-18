$ErrorActionPreference = "Stop"

# Gateway Service
Invoke-WebRequest -Uri "https://start.spring.io/starter.zip?type=maven-project&language=java&bootVersion=3.3.2&baseDir=gateway-service&groupId=com.spotgrid&artifactId=gateway-service&name=gateway-service&description=API%20Gateway&packageName=com.spotgrid.gateway&packaging=jar&javaVersion=21&dependencies=cloud-gateway,actuator" -OutFile "gateway.zip"
Expand-Archive -Path "gateway.zip" -DestinationPath "." -Force
Remove-Item -Path "gateway.zip"

# Auth Service
Invoke-WebRequest -Uri "https://start.spring.io/starter.zip?type=maven-project&language=java&bootVersion=3.3.2&baseDir=auth-service&groupId=com.spotgrid&artifactId=auth-service&name=auth-service&description=Authentication%20Service&packageName=com.spotgrid.auth&packaging=jar&javaVersion=21&dependencies=web,data-jpa,postgresql,flyway,validation,security,actuator" -OutFile "auth.zip"
Expand-Archive -Path "auth.zip" -DestinationPath "." -Force
Remove-Item -Path "auth.zip"

Write-Host "Spring Boot applications generated."
