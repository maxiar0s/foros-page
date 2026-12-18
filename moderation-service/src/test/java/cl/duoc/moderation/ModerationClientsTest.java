package cl.duoc.moderation;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestTemplate;

class ModerationClientsTest {
    @Test void identityClientReturnsIdentityAndSwallowsConnectionErrors() {
        RestTemplate http = mock(RestTemplate.class);
        IdentityClient client = new IdentityClient(http);
        ReflectionTestUtils.setField(client, "base", "http://users:8081");
        when(http.exchange(eq("http://users:8081/api/auth/me"), eq(HttpMethod.GET), any(HttpEntity.class), eq(Identity.class)))
                .thenReturn(new ResponseEntity<>(new Identity(1L, "root", "ADMIN"), HttpStatus.OK))
                .thenThrow(new ResourceAccessException("down"));
        assertThat(client.authenticate("token").role()).isEqualTo("ADMIN");
        assertThat(client.authenticate("token")).isNull();
    }

    @Test void forumClientDeletesBansAndRestoresWithBearerToken() {
        RestTemplate http = mock(RestTemplate.class);
        ForumClient client = new ForumClient(http);
        ReflectionTestUtils.setField(client, "base", "http://forum:8082");
        client.deleteTopic(12L, "token");
        client.deleteComment(12L, 4L, "token");
        client.banTopic(12L, "token");
        client.restoreTopic(12L, "token");
        client.banComment(12L, 4L, "token");
        client.restoreComment(12L, 4L, "token");
        verify(http).exchange(eq("http://forum:8082/api/topics/12"), eq(HttpMethod.DELETE), any(HttpEntity.class), eq(Void.class));
        verify(http).exchange(eq("http://forum:8082/api/topics/12/comments/4"), eq(HttpMethod.DELETE), any(HttpEntity.class), eq(Void.class));
        verify(http).exchange(eq("http://forum:8082/api/topics/12/ban"), eq(HttpMethod.PUT), any(HttpEntity.class), eq(Void.class));
        verify(http).exchange(eq("http://forum:8082/api/topics/12/ban"), eq(HttpMethod.DELETE), any(HttpEntity.class), eq(Void.class));
        verify(http).exchange(eq("http://forum:8082/api/topics/12/comments/4/ban"), eq(HttpMethod.PUT), any(HttpEntity.class), eq(Void.class));
        verify(http).exchange(eq("http://forum:8082/api/topics/12/comments/4/ban"), eq(HttpMethod.DELETE), any(HttpEntity.class), eq(Void.class));
    }
}
