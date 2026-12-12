# LAB13 - étape 14 : Dockerfile de l'API Spring Boot (code de l'énoncé)
# Le jar doit exister avant "docker build" : mvn -B package --file spring-api/pom.xml
FROM eclipse-temurin:21-jre
WORKDIR /app
COPY target/*.jar app.jar
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]
