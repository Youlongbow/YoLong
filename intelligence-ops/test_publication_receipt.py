import unittest
from publication_receipt import carry_evidence,content_digest

class PublicationEvidenceTests(unittest.TestCase):
    def setUp(self):
        self.archives={l:{'s':{'slug':'s','body':l,'sourceUrls':['https://example.org/a']}} for l in ('zh','en')}
        self.history=[{'archive_revision':'first','run_id':'10','observed_at':'2026-01-01T00:00:00Z','accepted_records':[{'slug':'s','submission':{'submission_commit':'original'},'editorial':{'checks':{'factsAligned':True}}}]}]
    def test_pending_evidence_survives_empty_retry(self):
        rows=carry_evidence(self.history,[],self.archives,lambda _:self.archives,'11','2026-01-01T00:10:00Z')
        self.assertEqual(rows[0]['accepted_run_id'],'10')
        self.assertEqual(rows[0]['submission']['submission_commit'],'original')
        self.assertEqual(rows[0]['content_digest'],content_digest(self.archives,'s'))
        later=carry_evidence([{'accepted_records':rows}],[],self.archives,lambda _:None,'12','later')
        self.assertEqual(later,rows)
    def test_changed_body_cannot_reuse_editor_attestation(self):
        changed={l:{'s':{**self.archives[l]['s'],'body':'changed'}} for l in ('zh','en')}
        self.assertEqual(carry_evidence(self.history,[],changed,lambda _:self.archives,'11','later'),[])
    def test_new_edit_supersedes_prior_evidence(self):
        rows=carry_evidence(self.history,[{'slug':'s','submission':{'submission_commit':'new'}}],self.archives,lambda _:self.archives,'11','later')
        self.assertEqual(len(rows),1)
        self.assertEqual(rows[0]['submission']['submission_commit'],'new')
        self.assertEqual(rows[0]['accepted_run_id'],'11')
