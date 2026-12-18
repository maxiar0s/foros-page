package cl.duoc.moderation;

import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.test.web.servlet.MockMvc;

@WebMvcTest(ModerationController.class)
@org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc(addFilters = false)
class ModerationControllerTest {
    @Autowired MockMvc http;
    @MockBean IdentityClient identities;
    @MockBean ForumClient forum;

    @Test void requiresBearerIdentityAndRejectsForgedRole() throws Exception {
        http.perform(delete("/api/moderation/topics/12").header("X-Role", "ADMIN"))
                .andExpect(status().isUnauthorized());
        when(identities.authenticate("user-token")).thenReturn(new Identity(7L, "member", "USER"));
        http.perform(delete("/api/moderation/topics/12").header("Authorization", "Bearer user-token")
                        .header("X-Role", "ADMIN"))
                .andExpect(status().isForbidden());
        verify(forum, never()).banTopic(12L, "user-token");
    }

    @Test void missingOrUnresolvableBearerTokenIsUnauthorized() throws Exception {
        http.perform(delete("/api/moderation/topics/12").header("Authorization", "Bearer "))
                .andExpect(status().isUnauthorized());
        when(identities.authenticate("unknown-token")).thenReturn(null);
        http.perform(delete("/api/moderation/topics/12").header("Authorization", "Bearer unknown-token"))
                .andExpect(status().isUnauthorized());
        when(identities.authenticate("null-id")).thenReturn(new Identity(null, "ghost", "ADMIN"));
        http.perform(delete("/api/moderation/topics/12").header("Authorization", "Bearer null-id"))
                .andExpect(status().isUnauthorized());
    }

    @Test void adminTopicsAndCommentsAreDelegatedToForumApi() throws Exception {
        when(identities.authenticate("admin-token")).thenReturn(new Identity(1L, "root", "ADMIN"));
        http.perform(delete("/api/moderation/topics/12").header("Authorization", "Bearer admin-token"))
                .andExpect(status().isNoContent());
        http.perform(delete("/api/moderation/topics/12/comments/4").header("Authorization", "Bearer admin-token"))
                .andExpect(status().isNoContent());
        verify(forum).deleteTopic(12L, "admin-token");
        verify(forum).deleteComment(12L, 4L, "admin-token");
    }

    @Test void adminBanAndRestoreAreDelegatedToForumApi() throws Exception {
        when(identities.authenticate("admin-token")).thenReturn(new Identity(1L, "root", "ADMIN"));
        http.perform(put("/api/moderation/topics/12/ban").header("Authorization", "Bearer admin-token"))
                .andExpect(status().isNoContent());
        http.perform(delete("/api/moderation/topics/12/ban").header("Authorization", "Bearer admin-token"))
                .andExpect(status().isNoContent());
        http.perform(put("/api/moderation/topics/12/comments/4/ban").header("Authorization", "Bearer admin-token"))
                .andExpect(status().isNoContent());
        http.perform(delete("/api/moderation/topics/12/comments/4/ban").header("Authorization", "Bearer admin-token"))
                .andExpect(status().isNoContent());
        verify(forum).banTopic(12L, "admin-token");
        verify(forum).restoreTopic(12L, "admin-token");
        verify(forum).banComment(12L, 4L, "admin-token");
        verify(forum).restoreComment(12L, 4L, "admin-token");
    }
}
