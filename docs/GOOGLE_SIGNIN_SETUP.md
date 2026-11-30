# Panduan Aktivasi Native Google Sign-In (Android)

Layer UI (`GoogleSignInButton`), `Session.loginWithGoogle()`, dan `AuthService.loginWithGoogle()` (`POST /v1/app/auth/google`) sudah terpasang di `bioverse_app/`.

Untuk mengaktifkan popup Google Sign-In native di perangkat Android:

1. **Ambil SHA-1 keystore Android** (debug & release):
   ```bash
   cd bioverse_app/android
   ./gradlew signingReport
   ```
2. **Daftarkan SHA-1 di Firebase / Google Cloud Console** (project `bioverse-769d9`):
   - Tambahkan Android app dengan `applicationId` yang sesuai (`bioverse_app/android/app/build.gradle.kts`).
   - Masukkan SHA-1 dan unduh **`google-services.json`** ke `bioverse_app/android/app/google-services.json`.
   - Salin **Web Client ID** (serverClientId) untuk verifikasi token di backend.
3. **Tambahkan package `google_sign_in`**:
   ```bash
   cd bioverse_app
   flutter pub add google_sign_in
   ```
4. **Ganti dialog QA di `auth_widgets.dart`**:
   - Panggil `GoogleSignIn(serverClientId: '<WEB_CLIENT_ID>').signIn()` lalu teruskan `auth.idToken` langsung ke `context.read<Session>().loginWithGoogle(idToken)`.
