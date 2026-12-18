# Forum backend Maven archetype

This directory is a standalone Maven archetype project. It generates a minimal Java 17 Spring Boot backend skeleton (not the existing forum or users services). The archetype template is under `src/main/resources/archetype-resources`.

## Generate a backend project

From the repository root, install the archetype into the local Maven repository:

```sh
mvn -f archetype/pom.xml install
```

Then generate a project interactively:

```sh
mvn archetype:generate \
  -DarchetypeGroupId=cl.duoc \
  -DarchetypeArtifactId=forum-backend-archetype \
  -DarchetypeVersion=1.0.0 \
  -DgroupId=cl.example \
  -DartifactId=my-forum-backend \
  -Dversion=1.0.0-SNAPSHOT \
  -Dpackage=cl.example.forum \
  -DinteractiveMode=false
```

The generated directory contains a Spring Boot application, a Java 17 Maven build, and a default `application.yml`. From that directory run `mvn test` and `mvn spring-boot:run`. Generation has not been applied to the existing services; they retain their existing source and contracts.

## Relation to the project services

`users-service`, `forum-service` and `moderation-service` predate this archetype and were not regenerated from it, but they follow the conventions it generates:

| Convention | Archetype output | Project services |
|---|---|---|
| Java 17 + Spring Boot 3.3.5 | generated `pom.xml` | `users-service`, `forum-service`, `moderation-service` poms |
| Base package `cl.duoc.<service>` | `${package}` | `cl.duoc.users`, `cl.duoc.forum`, `cl.duoc.moderation` |
| `<Name>Application` entry point | `Application.java` | `UsersServiceApplication`, `ForumServiceApplication`, `ModerationApplication` |
| Externalized configuration | `application.yml` | the same file in each service |
| One Docker image per service | service `Dockerfile` | `Dockerfile` in each service |

Generation was verified for this delivery: `mvn -f archetype/pom.xml install`, then `mvn archetype:generate … -Dpackage=cl.example.forum -DinteractiveMode=false`, then `mvn test` inside the generated project (BUILD SUCCESS).
