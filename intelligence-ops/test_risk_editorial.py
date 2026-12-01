import unittest
from risk_editorial import guidance
class RiskEditorialTests(unittest.TestCase):
    def test_project_and_personnel(self):
        g=guidance("Chinese workers kidnapped near Simandou")
        self.assertTrue(any("Personnel" in x for x in g["domains_to_check"]))
        self.assertTrue(any("Project-specific" in x for x in g["domains_to_check"]))
    def test_disruption(self):
        self.assertTrue(any("logistics" in x for x in guidance("Port closure disrupts shipping")["domains_to_check"]))
    def test_no_invented_rating(self):
        self.assertTrue(any("invented risk ratings" in x for x in guidance("Mine update")["requirements"]))
