# Stage 1: Build Spring Boot executable JAR using Maven + Java 21
FROM maven:3.9-eclipse-temurin-21 AS builder
WORKDIR /build
COPY pom.xml .
COPY src ./src
RUN mvn -B -DskipTests clean package

# Stage 2: Lightweight Java 21 runtime
FROM eclipse-temurin:21-jre-alpine
WORKDIR /app
RUN mkdir -p /app/uploads/articles /app/uploads/blogs /app/uploads/handwriting /app/uploads/profile-photos
COPY --from=builder /build/target/platform-*.jar app.jar
EXPOSE 10000
ENTRYPOINT ["sh", "-c", "java ${JAVA_TOOL_OPTIONS:-} -Dserver.port=${PORT:-10000} -jar /app/app.jar"]
