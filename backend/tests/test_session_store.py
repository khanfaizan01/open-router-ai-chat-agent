import unittest

from models import ChatSettings
from session_store import InMemorySessionStore, Session


class SessionStoreTests(unittest.TestCase):
    def test_session_title_and_recent_order(self) -> None:
        store = InMemorySessionStore()

        first_session = store.create(ChatSettings(reasoning_effort="low"))
        first_session.append_user("Explain the Python asyncio event loop")

        second_session = store.create(ChatSettings(reasoning_effort="high"))
        second_session.append_user("Explain the difference between REST and GraphQL")

        sessions = store.list()

        self.assertEqual(first_session.title, "Explain the Python asyncio event loop")
        self.assertEqual(second_session.title, "Explain the difference between REST and GraphQL")
        self.assertEqual(sessions[0].session_id, second_session.session_id)
        self.assertEqual(sessions[1].session_id, first_session.session_id)

    def test_delete_session_removes_it(self) -> None:
        store = InMemorySessionStore()
        session = store.create(ChatSettings(reasoning_effort="low"))

        removed = store.delete(session.session_id)

        self.assertTrue(removed)
        self.assertIsNone(store.get(session.session_id))
        self.assertEqual(store.list(), [])


if __name__ == "__main__":
    unittest.main()
