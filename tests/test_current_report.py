import json
import pathlib
import unittest

ROOT=pathlib.Path(__file__).resolve().parents[1]
SITE=ROOT/"site"

class CurrentReportTests(unittest.TestCase):
    def test_snapshot_is_aggregate_only(self):
        doc=json.loads((SITE/"data/current-report.json").read_text(encoding="utf-8"))
        self.assertTrue(doc["public"])
        self.assertEqual(doc["schema"],1)
        bank=doc["bank"]
        self.assertEqual(bank["totalOrganizations"],bank["configured"]+bank["notConfigured"])
        self.assertEqual(bank["totalOrganizations"],2878)
        self.assertNotIn("accountNumbers",bank)
        self.assertNotIn("records",bank)
        tthc=doc["tthc"]
        for key in ("inProgress","rejected","completed","onTimeReported"):
            self.assertEqual(sum(row[key] for row in tthc["procedures"]),tthc[key])
        self.assertEqual(len(tthc["procedures"]),3)
        pay=doc["payment"]
        self.assertEqual(pay["subunits"]["count"],46)
        city=pay["city"]
        self.assertNotIn("paidAmountVnd",city)
        self.assertNotIn("paidAmountVnd",pay["subunits"])
        self.assertEqual(city["rateDenominator"],city["officialMembers"]+city["temporaryMembers"]-city["exemptMembers"])
        self.assertAlmostEqual(city["reportedRatePercent"],100*city["paidCases"]/city["rateDenominator"],places=2)
        self.assertNotEqual(city["totalMembers"],pay["subunits"]["totalMembers"])

    def test_new_snapshot_and_qa_are_public(self):
        js=(SITE/"assets/app.js").read_text(encoding="utf-8")
        menu=json.loads((SITE/"data/menu.json").read_text(encoding="utf-8"))["visible"]
        self.assertTrue(menu["overview"])
        self.assertFalse(menu["finance"])
        for key in ("chinh-thuc","tam-thoi","nhan-xet","dang-phi"):
            self.assertFalse(menu[key])
        self.assertFalse(menu["units"])
        self.assertIn("currentReportDetail(view)",js)
        self.assertIn("procedureReportSummary(id)",js)
        self.assertIn("if(id==='tthc-stats'||id==='bank-stats')return false;",js)
        self.assertIn("const REPORT_VIEWS=new Set(['overview']);",js)
        overview=js.split("function currentReportOverview(){",1)[1].split("function reportPeriodLabel",1)[0]
        for field in ("onTimeReported","lateReported","officialMembers","temporaryMembers","exemptMembers","rateDenominator","overHundredPercentRows"):
            self.assertIn(field,overview)
        self.assertNotIn("paidAmountVnd",overview)
        self.assertNotIn("cds-report-source",overview)
        self.assertNotIn("Excel",overview)
        self.assertTrue(menu["qa-all"])
        self.assertIn("const PUBLIC_SNAPSHOT_AND_QA_ONLY=true;",js)
        self.assertIn("if(PUBLIC_SNAPSHOT_AND_QA_ONLY)return currentReportOverview();",js)
        self.assertIn("read('data/current-report.json')",js)
        self.assertNotIn("const PUBLIC_QA_ONLY=true;",js)
        for page in ("index.html","hoi-dap.html"):
            html=(SITE/page).read_text(encoding="utf-8")
            self.assertIn('assets/report-dec2026.css?v=20261201',html)
            self.assertIn('data-view="overview">Xem số liệu mới',html)
            self.assertIn('data-view="qa-all">Tra cứu hỏi – đáp',html)
            self.assertNotIn('>Thống kê đảng phí <span>↗</span>',html)

if __name__=="__main__":
    unittest.main()
