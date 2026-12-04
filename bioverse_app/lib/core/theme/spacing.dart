import 'package:flutter/widgets.dart';

/// One spacing scale for every screen, so margins stop drifting between
/// 8/12/16. Page edges are 20 (16 looked cramped on 1080p phones).
class Gap {
  Gap._();

  static const xs = 4.0;
  static const sm = 8.0;
  static const md = 12.0;
  static const lg = 16.0;
  static const xl = 24.0;

  /// Horizontal margin between screen edge and content.
  static const page = 20.0;

  /// Space above a section title.
  static const section = 28.0;
}

class Insets {
  Insets._();

  /// Scrollable page body.
  static const page = EdgeInsets.fromLTRB(Gap.page, Gap.sm, Gap.page, 32);

  /// Sticky action bar under a page (Pay, Continue, Submit).
  static const bottomBar = EdgeInsets.fromLTRB(Gap.page, Gap.md, Gap.page, Gap.lg);
}
