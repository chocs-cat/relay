"""Tests for tools/check.py: one good tree, then one breakage per rule."""

import json
import shutil
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))

import check  # noqa: E402


def write(path, text):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(text)


def skill(name, body="", description="Does a thing."):
    return f"---\nname: {name}\ndescription: {description}\n---\n\n{body}\n"


class CheckTest(unittest.TestCase):
    def setUp(self):
        self.root = Path(tempfile.mkdtemp())
        self.addCleanup(shutil.rmtree, self.root)
        write(self.root / ".claude-plugin/marketplace.json", json.dumps(
            {"name": "relay", "plugins": [{"name": "relay", "source": "./plugins/relay"}]}))
        write(self.root / ".release-please-manifest.json", json.dumps({".": "0.1.0"}))
        self.plugin = self.root / "plugins/relay"
        write(self.plugin / ".claude-plugin/plugin.json", json.dumps({"name": "relay", "version": "0.1.0"}))
        write(self.plugin / "skills/go/SKILL.md", skill("go", "Then run `relay:plan`."))
        write(self.plugin / "skills/plan/SKILL.md", skill("plan", "Copy `templates/brief.md`."))
        write(self.plugin / "skills/plan/templates/brief.md", "# Brief\n")

    def add_plugin(self, name):
        catalog = self.root / ".claude-plugin/marketplace.json"
        data = json.loads(catalog.read_text())
        data["plugins"].append({"name": name, "source": f"./plugins/{name}"})
        catalog.write_text(json.dumps(data))
        plugin = self.root / "plugins" / name
        write(plugin / ".claude-plugin/plugin.json", json.dumps({"name": name, "version": "0.1.0"}))
        return plugin

    def assertProblem(self, fragment):
        errors = check.check(self.root)
        self.assertTrue(any(fragment in e for e in errors), f"{fragment!r} not in {errors}")

    def migrations(self, entries, front="stamp: 1\nsystem: relay\nsource: https://example.com/relay"):
        write(self.plugin / "skills/plan/MIGRATIONS.md", f"---\n{front}\n---\n\n# Migrations\n\n{entries}")

    GOOD_ENTRIES = (
        "## 2: A change\n\n- **Detect:** it is there.\n- **Apply:** put it there.\n\n"
        "## 1: Baseline\n\nNothing to apply.\n"
    )

    def test_good_migrations_pass(self):
        self.migrations(self.GOOD_ENTRIES)
        self.assertEqual(check.check(self.root), [])

    def test_migrations_system_mismatch(self):
        self.migrations(self.GOOD_ENTRIES, front="stamp: 1\nsystem: other\nsource: x")
        self.assertProblem("isn't the plugin's name")

    def test_migrations_without_source(self):
        self.migrations(self.GOOD_ENTRIES, front="stamp: 1\nsystem: relay")
        self.assertProblem("has no source")

    def former_sources(self, value):
        self.migrations(self.GOOD_ENTRIES, front="stamp: 1\nsystem: relay\nsource: https://example.com/relay\n"
                                                 f"former_sources: {value}")

    def test_migrations_former_sources(self):
        for value in ("[https://example.com/old]", "[https://example.com/old, https://example.com/older]"):
            with self.subTest(value):
                self.former_sources(value)
                self.assertEqual(check.check(self.root), [])

    def test_migrations_malformed_former_sources(self):
        for value in ("https://example.com/old", "\n  - https://example.com/old", "[]", "[old]",
                      "[https://example.com/old https://example.com/older]"):
            with self.subTest(value):
                self.former_sources(value)
                self.assertProblem("isn't a one-line list of addresses")

    def test_migrations_former_sources_with_the_current_source(self):
        self.former_sources("[https://example.com/old, https://example.com/relay]")
        self.assertProblem("former_sources lists the current source")

    def test_migrations_with_a_gap(self):
        self.migrations(self.GOOD_ENTRIES.replace("## 2:", "## 3:"))
        self.assertProblem("without gaps")

    def test_migrations_oldest_first(self):
        self.migrations("## 1: Baseline\n\nNothing.\n\n## 2: A change\n\n- **Detect:** x\n- **Apply:** y\n")
        self.assertProblem("without gaps")

    def test_migration_without_apply(self):
        self.migrations(self.GOOD_ENTRIES.replace("- **Apply:** put it there.\n", ""))
        self.assertProblem("migration 2 has no **Apply:** line")

    def test_migrations_bad_heading(self):
        self.migrations("## Version 2\n\n" + self.GOOD_ENTRIES)
        self.assertProblem("isn't a '## <N>: <title>' heading")

    def test_migrations_missing_template(self):
        self.migrations(self.GOOD_ENTRIES.replace("put it there", "copy `templates/nope.md`"))
        self.assertProblem("templates/nope.md")

    def test_good_tree_passes(self):
        self.assertEqual(check.check(self.root), [])

    def test_this_repository_passes(self):
        self.assertEqual(check.check(ROOT), [])

    def test_plugin_name_mismatch(self):
        write(self.plugin / ".claude-plugin/plugin.json", json.dumps({"name": "other", "version": "0.1.0"}))
        self.assertProblem("isn't the catalog's")

    def test_version_not_semver(self):
        write(self.plugin / ".claude-plugin/plugin.json", json.dumps({"name": "relay", "version": "1.0"}))
        self.assertProblem("isn't SemVer")

    def test_version_differs_from_release_please(self):
        write(self.root / ".release-please-manifest.json", json.dumps({".": "0.2.0"}))
        self.assertProblem(".release-please-manifest.json has '0.2.0'")

    def test_skill_name_mismatch(self):
        write(self.plugin / "skills/go/SKILL.md", skill("relay-go"))
        self.assertProblem("doesn't match its directory")

    def test_missing_skill_md(self):
        (self.plugin / "skills/empty").mkdir()
        self.assertProblem("no SKILL.md")

    def test_description_too_long(self):
        write(self.plugin / "skills/go/SKILL.md", skill("go", description="x" * 1025))
        self.assertProblem("over 1024")

    def test_unknown_skill_reference(self):
        write(self.plugin / "skills/go/SKILL.md", skill("go", "Run `relay:next`."))
        self.assertProblem("relay:next names no skill")

    def test_retired_skill_named_only_in_migrations(self):
        self.migrations(self.GOOD_ENTRIES.replace("put it there", "replace `relay:release`"))
        self.assertEqual(check.check(self.root), [])
        write(self.plugin / "skills/go/SKILL.md", skill("go", "Then run `relay:release`."))
        self.assertProblem("relay:release names no skill")

    def test_missing_template(self):
        write(self.plugin / "skills/plan/SKILL.md", skill("plan", "Copy `templates/gone.md`."))
        self.assertProblem("templates/gone.md, which doesn't exist")

    def test_template_in_the_setup_skill(self):
        write(self.plugin / "skills/setup/SKILL.md", skill("setup"))
        write(self.plugin / "skills/setup/templates/stamp.toml", "stamp = 1\n")
        write(self.plugin / "skills/update/SKILL.md", skill("update", "Copy `templates/stamp.toml`."))
        self.assertEqual(check.check(self.root), [])

    def test_plugin_with_neither_skills_nor_hooks(self):
        self.add_plugin("empty")
        self.assertProblem("neither a skills/ directory nor hooks/hooks.json")

    def test_hooks_only_plugin_may_name_another_plugins_skill(self):
        band = self.add_plugin("band")
        write(band / "hooks/hooks.json", json.dumps({"modules": ["./register.tsx"]}))
        write(band / ".claude-plugin/plugin.json", json.dumps(
            {"name": "band", "version": "0.1.0", "description": "Runs relay:go."}))
        self.assertEqual(check.check(self.root), [])

    def test_old_skill_name(self):
        write(self.plugin / "skills/go/SKILL.md", skill("go", "Then run `/relay-next`."))
        self.assertProblem("names a pre-plugin skill")

    def test_old_names_allowed_in_setup(self):
        write(self.plugin / "skills/setup/SKILL.md", skill("setup", "Upgrade from `relay-next`."))
        self.assertEqual(check.check(self.root), [])

    def test_planning_branch_is_not_an_old_name(self):
        write(self.plugin / "skills/go/SKILL.md", skill("go", "Branch `plan/relay-setup` or `plan/relay-update`."))
        self.assertEqual(check.check(self.root), [])

    def band_level(self, level):
        write(self.plugin / "skills/update/SKILL.md", skill("update"))
        write(self.plugin / "skills/update/MIGRATIONS.md",
              "---\nstamp: 1\nsystem: relay\nsource: https://example.com/relay\n---\n\n" + self.GOOD_ENTRIES)
        band = self.add_plugin("band")
        write(band / "hooks/hooks.json", "{}")
        write(band / "hooks/register.tsx", f"const RELAY_LEVEL = {level}\n")

    def test_band_level_matches_newest_migration(self):
        self.band_level(2)
        self.assertEqual(check.check(self.root), [])

    def test_band_level_behind_newest_migration(self):
        self.band_level(1)
        self.assertProblem("RELAY_LEVEL is 1, the newest migration is 2")


if __name__ == "__main__":
    unittest.main()
