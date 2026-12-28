# Build
FROM eclipse-temurin:21-jdk AS build
WORKDIR /src
COPY .mvn .mvn
COPY mvnw pom.xml ./
RUN ./mvnw -q -B dependency:go-offline
COPY src src
RUN ./mvnw -q -B -DskipTests package \
 && cp target/backend-*.jar app.jar \
 && java -Djarmode=tools -jar app.jar extract --destination /app

# Run: tuned for Render's free instance (512 MB RAM, little CPU)
FROM eclipse-temurin:21-jre
WORKDIR /app
COPY --from=build /app .
RUN useradd --system app && mkdir uploads && chown app uploads
USER app
CMD ["java", "-XX:MaxRAMPercentage=50", "-XX:+UseSerialGC", "-XX:TieredStopAtLevel=1", "-Xss512k", "-jar", "app.jar"]
