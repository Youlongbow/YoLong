import unittest
from review import assess
class ReviewTest(unittest.TestCase):
    def test_uranium_mistranslation_rejected(self):
        url="https://example.org/official"
        en={"title":"Uranium project cybersecurity incident update","summary":"Uranium project update","region":"Wyoming","body":"Cyberattack at uranium plant. "*8,"eventDate":"2026-11-20","sourceUrls":[url]}
        zh={"title":"美国钨矿项目发生网络攻击事件","summary":"美国钨矿安全更新","region":"怀俄明","body":"钨矿发生网络攻击，安全团队正在调查。"*9,"eventDate":"2026-11-20","sourceUrls":[url]}
        event={"slug":"test-uranium","date":"2026-11-30","category":"security","zh":zh,"en":en}
        scores={"facts":25,"strategy":25,"judgment":20,"business":20,"expression":10}
        result=assess(event,scores,[url],"reviewer")
        self.assertFalse(result["passed"])
        self.assertIn("Uranium translation mismatch",result["errors"])
if __name__=="__main__": unittest.main()
