import 'package:flutter/material.dart';
import 'package:flutter_svg/flutter_svg.dart';

import '../theme/app_colors.dart';

const appTagline = 'Restore nature, daily.';

/// Logo mark + wordmark. Uses crisp vector `assets/images/logo_mark.svg`
/// so splash and auth headers stay sharp at any resolution.
class BrandMark extends StatelessWidget {
  const BrandMark({super.key, this.size = 28, this.showName = true, this.light = false});
  final double size;
  final bool showName;
  final bool light;

  @override
  Widget build(BuildContext context) {
    final color = light ? Colors.white : AppColors.navy;
    return Row(mainAxisSize: MainAxisSize.min, children: [
      Container(
        // The mark is teal; on dark/teal backgrounds give it a white badge.
        padding: light ? EdgeInsets.all(size * 0.15) : EdgeInsets.zero,
        decoration: light ? BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(size * 0.3)) : null,
        child: SvgPicture.asset(
          'assets/images/logo_mark.svg',
          height: size,
          fit: BoxFit.contain,
          placeholderBuilder: (_) => Icon(Icons.all_inclusive_rounded, size: size, color: light ? Colors.white : AppColors.primary),
        ),
      ),
      if (showName) ...[
        SizedBox(width: size * 0.3),
        Text('BioVerse', style: TextStyle(fontFamily: 'Nunito', fontSize: size * 0.8, fontWeight: FontWeight.w800, color: color)),
      ],
    ]);
  }
}
