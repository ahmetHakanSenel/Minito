# Ekran envanteri

Tarih: 27 Aralık 2026. Dokunulabilen öğeler koddan betikle çıkarıldı. 206 satırın hepsi aynı gün koddan denetlendi ve bulunan sorunlar düzeltildi. 201 satır ayrıca Android emülatöründe, sahte bir sunucuyla çalışırken denendi (✓); gerçek telefonda ve iPhone'da denenmedi. Kalanlar 3. bölümün sonunda. Amaç: neye bakılmadığı görünsün.

| İşaret | Anlamı |
|---|---|
| ☐ | Bakılmadı |
| K | Kod okundu, sorun görülmedi |
| ✓ | Uygulama çalışırken ya da testte görüldü |
| ✗ | Sorun var |
| – | Bu ekranda yok |

- **K, ✓ değildir.** Hizalama, klavye, taşma ve hız koddan anlaşılmaz.
- Satır numaraları yukarıdaki tarihe aittir, kod değişince kayar. Öğeyi numarasıyla değil bileşeni ve yazısıyla bulun.
- Ekrana öğe eklenince aynı değişiklikte buraya satırı eklenir; silinen öğenin satırı silinir, numarası yeniden kullanılmaz.
- Değişkenden gelen yazılar `kod` biçiminde durur. "(yazısız)" satırında betik yazıyı bulamadı: ya simge düğmesi ya da yazısı başka bileşende. Ekran okuyucu etiketi ayrıca denetlenmeli.
- Betik `on…` işleyicilerini ve açılan pencereleri tanır. Sistem geri tuşu, bildirimler ve uygulama kısayolları listede yoktur.

## 1. Ekranlar ve durumları

13 ekran. Yazılar iki dilde de (`tr.json`, `en.json`) denetlenir.

| Ekran | Yükleniyor | Boş | Hata | Çevrimdışı | Küçük ekran | Büyük yazı | Klavye | Ekran okuyucu | TR | EN |
|---|---|---|---|---|---|---|---|---|---|---|
| `app/account.tsx` | – | – | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| `app/focus.tsx` | – | – | ✓ | ✓ | ✓ | ✓ | – | ✓ | ✓ | ✓ |
| `app/history.tsx` | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | – | ✓ | ✓ | ✓ |
| `app/index.tsx` | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| `app/login.tsx` | ✓ | – | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| `app/panic.tsx` | – | – | – | ✓ | ✓ | ✓ | – | ✓ | ✓ | ✓ |
| `app/planner.tsx` | – | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| `app/privacy.tsx` | ✓ | – | ✓ | ✓ | ✓ | ✓ | – | ✓ | ✓ | ✓ |
| `app/settings.tsx` | – | – | ✓ | ✓ | ✓ | ✓ | – | ✓ | ✓ | ✓ |
| `app/sounds.tsx` | – | – | ☐ | ✓ | ✓ | ✓ | – | ✓ | ✓ | ✓ |
| `app/stats.tsx` | – | ✓ | – | ✓ | ✓ | ✓ | – | ✓ | ✓ | ✓ |
| `app/success.tsx` | – | – | – | ✓ | ✓ | ✓ | – | ✓ | ✓ | ✓ |
| `app/timer.tsx` | – | – | ✓ | ✓ | ✓ | ✓ | – | ✓ | ✓ | ✓ |

## 2. Dokunulan öğeler

206 satır.

### app/account.tsx

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M001 | 22 | AccountScreen | pencere `dialog.alert` | Planların güvende / Artık her cihazdan giriş yapabilirsin. | ✓ |
| M002 | 29 | AccountScreen | TouchableOpacity `onPress` | Geri | ✓ |
| M003 | 41 | AccountScreen | AuthForm `onDone` | Planların kaybolmasın / Hesap açarsan planların yeni telefonuna da gelir ve her gün daha çok plan yapabilirsin. | ✓ |

### app/focus.tsx

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M004 | 340 | FocusModeScreen | TouchableOpacity `onPress` | Ana ekrana dön | ✓ |
| M005 | 373 | FocusModeScreen | ConfettiAnimation `onComplete` | (yazısız) | ✓ |
| M006 | 434 | FocusModeScreen | TouchableOpacity `onPress` | Hazırım | ✓ |
| M007 | 465 | FocusModeScreen | FocusCard `onNext, onPrevious, onComplete, onToggleTimer` | (yazısız) | ✓ |
| M008 | 478 | FocusModeScreen | StuckHelp `onPick` | (yazısız) | ✓ |
| M009 | 488 | FocusModeScreen | InlineTimer `onCompletionStateChange` | (yazısız) | ✓ |
| M196 | 397 | FocusModeScreen | TouchableOpacity `onPress` | Kapat | ✓ |
| M198 | 548 | FocusModeScreen | FloatingAudioButton (yalnızca iOS) | Odak sesleri | K |

### app/history.tsx

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M010 | 70 | HistoryScreen | TaskHistoryRow `onOpen, onDelete` | (yazısız) | ✓ |
| M011 | 106 | HistoryScreen | TouchableOpacity `onPress` | Eski planlar yüklenemedi. / Tekrar dene | ✓ |
| M012 | 124 | HistoryScreen | TouchableOpacity `onPress` | Geri | ✓ |
| M013 | 139 | HistoryScreen | FlatList `onEndReached, onEndReachedThreshold` | (yazısız) | ✓ |
| M014 | 148 | HistoryScreen | RefreshControl `onRefresh` | (yazısız) | ✓ |
| M197 | 103 | HistoryScreen | TouchableOpacity `onPress` | Liste yenilenemedi. / Tekrar dene | ✓ |
### app/index.tsx

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M015 | 204 | HomeScreen | pencere `dialog.confirm` | Şimdilik plan hakkın doldu / Yine de başla / İptal | ✓ |
| M016 | 231 | HomeScreen | pencere `dialog.alert` | Hata / Oturumunun süresi doldu. Lütfen yeniden giriş yap. | ✓ |
| M017 | 236 | HomeScreen | pencere `dialog.alert` | Plan hazırlanamadı / Yazdığın burada duruyor. Tekrar deneyebilir ya da başka sözlerle yazabilirsin. | ✓ |
| M018 | 253 | HomeScreen | pencere `dialog.alert` | Bunu adımlara bölemiyorum / Yazılış biçimindeki bir şey Minito'nun yardım edebileceği alanın dışında kalıyor. Görevi başka bir şekilde anlatmayı dener misin? | ✓ |
| M019 | 321 | HomeScreen | TouchableOpacity `onPress` | (yazısız) | ✓ |
| M020 | 332 | HomeScreen | TouchableOpacity `onPress` | Adını ekle | ✓ |
| M021 | 347 | HomeScreen | TouchableOpacity `onPress` | Planlarımı sakla | ✓ |
| M022 | 362 | HomeScreen | HeaderUserWidget `onPress` | (yazısız) | ✓ |
| M023 | 366 | HomeScreen | ServiceNotice `onRetry` | (yazısız) | ✓ |
| M024 | 374 | HomeScreen | DisplayNameEditor `onSave, onClose` | (yazısız) | ✓ |
| M025 | 404 | HomeScreen | TouchableOpacity `onPress` | Kaldığın yerden devam et / Görevin / Adım {{current}} / {{total}} | ✓ |
| M026 | 421 | HomeScreen | TouchableOpacity `onPress` | Yarım kalan oturumu kapat | ✓ |
| M027 | 430 | HomeScreen | TouchableOpacity `onPress` | `reminder.due.isToday ? 'reminder.today' : 'reminder.tomorrow'` / Sonra hatırlat | ✓ |
| M028 | 458 | HomeScreen | TaskInput `onChangeText, onSubmit` | (yazısız) | ✓ |
| M029 | 474 | HomeScreen | ExampleTasks `onStart` | (yazısız) | ✓ |
| M030 | 477 | HomeScreen | TaskHistoryList `onOpen, onDelete, onRetry, onSeeAll` | (yazısız) | ✓ |
| M031 | 492 | HomeScreen | ReminderSheet `onPick, onRemove, onClose` | (yazısız) | ✓ |
| M032 | 501 | HomeScreen | DashboardModal `onNavigate` | (yazısız) | ✓ |

### app/login.tsx

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M033 | 21 | LoginScreen | PasswordResetForm `onClose` | (yazısız) | ✓ |
| M034 | 29 | LoginScreen | AuthForm `onForgotPassword` | En zoru başlamak / Minito'ya hoş geldin / Bir iş yaz. Küçük bir ilk adım al. | ✓ |

### app/panic.tsx

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M035 | 57 | PanicScreen | TouchableOpacity `onPress` | Kapat | ✓ |

### app/planner.tsx

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M036 | 183 | AddProjectModal | Modal `onRequestClose` | Yeni proje / Kapat / Proje adı | ✓ |
| M037 | 202 | AddProjectModal | TouchableOpacity `onPress` | Kapat | ✓ |
| M038 | 226 | AddProjectModal | TextInput `onChangeText` | Örn. Bitirme tezi | ✓ |
| M039 | 244 | AddProjectModal | TouchableOpacity `onPress` | `PROJECT_COLOR_NAMES[color]` | ✓ |
| M040 | 264 | AddProjectModal | TouchableOpacity `onPress` | Adımlar hazırlanıyor… / Minito'dan adım iste | ✓ |
| M041 | 283 | AddProjectModal | TouchableOpacity `onPress` | Şimdi değil | ✓ |
| M042 | 290 | AddProjectModal | TouchableOpacity `onPress` | İzin ver | ✓ |
| M043 | 307 | AddProjectModal | TouchableOpacity `onPress` | `task` | ✓ |
| M044 | 344 | AddProjectModal | TextInput `onChangeText, onSubmitEditing` | Yeni görev ekle… | ✓ |
| M045 | 357 | AddProjectModal | TouchableOpacity `onPress` | Adım ekle | ✓ |
| M046 | 378 | AddProjectModal | TouchableOpacity `onPress` | {{title}} adımını kaldır | ✓ |
| M047 | 394 | AddProjectModal | TouchableOpacity `onPress` | Proje oluştur | ✓ |
| M048 | 704 | PlannerScreen | TouchableOpacity `onPress` | Yeni proje | ✓ |
| M049 | 722 | PlannerScreen | TouchableOpacity `onPress` | Geri | ✓ |
| M050 | 760 | PlannerScreen | ProjectCard `onToggle` | (yazısız) | ✓ |
| M051 | 775 | PlannerScreen | AddProjectModal `onClose, onAdd, onCrisis` | (yazısız) | ✓ |

### app/privacy.tsx

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M052 | 54 | Button | AnimatedTouchableOpacity `onPress` | `title` | ✓ |
| M053 | 93 | Choice | Switch `onValueChange` | `title` | ✓ |
| M054 | 136 | PrivacyScreen | pencere `dialog.alert` | Hata / Veri dışa aktarılamadı | ✓ |
| M055 | 154 | PrivacyScreen | pencere `dialog.alert` | Başarılı / Verilerin dışa aktarıldı ve paylaşıma hazır | ✓ |
| M056 | 161 | PrivacyScreen | pencere `dialog.alert` | Hata / Veri dışa aktarılamadı | ✓ |
| M057 | 166 | PrivacyScreen | pencere `dialog.alert` | Hata / Veri dışa aktarılamadı | K |
| M058 | 174 | PrivacyScreen | pencere `dialog.alert` | Hata / Hesap silinemedi | ✓ |
| M059 | 178 | PrivacyScreen | pencere `dialog.confirm` | Hesabı sil / Hesabını silmek istediğinden emin misin? Bu işlem geri alınamaz. Tüm verilerin kalıcı olarak silinecek. / Sil / İptal | ✓ |
| M060 | 198 | PrivacyScreen | pencere `dialog.alert` | Başarılı / Hesabın silindi | ✓ |
| M061 | 208 | PrivacyScreen | pencere `dialog.alert` | Hata / Hesap silinemedi | ✓ |
| M062 | 219 | PrivacyScreen | TouchableOpacity `onPress` | Geri | ✓ |
| M063 | 252 | PrivacyScreen | Choice `onChange` | Yapay zekâ ile kişisel plan / Sana özel adımlar için yazdığın metin OpenAI'ye gönderilir. Bir adımda takılırsan o adım ve seçtiğin neden de gönderilir. Adın ve e-posta adresin gönderilmez. İzin vermezsen Minito hazır, genel adımlarla çalışır. | ✓ |
| M064 | 258 | PrivacyScreen | Choice `onChange` | Minito'yu geliştirmeye yardım et / Gerçekten işe yarayıp yaramadığını görmek için ilk adımı ya da bir odak oturumunu bitirmen gibi birkaç anı sayarız. Yazdıkların ve ne kadar odaklandığın bu sayıma hiç girmez. | ✓ |
| M204 | 141 | PrivacyScreen | pencere `dialog.alert` | Hata / Seçimin kaydedilemedi, bir şey değişmedi. | ✓ |
| M065 | 278 | PrivacyScreen | Button `onPress` | Verileri dışa aktar | ✓ |
| M066 | 294 | PrivacyScreen | Button `onPress` | Hesabı sil | ✓ |
| M067 | 307 | PrivacyScreen | Button `onPress` | Çıkış yap | ✓ |
### app/settings.tsx

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M068 | 59 | SettingRow | TouchableOpacity `onPress` | (yazısız) | ✓ |
| M069 | 110 | SettingsScreen | pencere `dialog.confirm` | İptal | ✓ |
| M070 | 135 | SettingsScreen | TouchableOpacity `onPress` | Geri | ✓ |
| M071 | 163 | SettingsScreen | TouchableOpacity `onPress` | (yazısız) | ✓ |
| M072 | 189 | SettingsScreen | Switch `onValueChange` | Titreşim | ✓ |
| M073 | 205 | SettingsScreen | Switch `onValueChange` | Bitiş sesi | ✓ |
| M074 | 222 | SettingsScreen | Switch `onValueChange` | Süre bitince haber ver | ✓ |
| M075 | 232 | SettingsScreen | SettingRow `onPress` | Tam vaktinde gelmesine izin ver | ✓ |
| M076 | 242 | SettingsScreen | SettingRow `onPress` | Gizlilik ve veri | ✓ |
| M077 | 248 | SettingsScreen | SettingRow `onPress` | Gizlilik politikası | ✓ |
| M078 | 255 | SettingsScreen | SettingRow `onPress` | Kullanım koşulları | ✓ |
| M079 | 262 | SettingsScreen | SettingRow `onPress` | Yardım ve SSS | ✓ |
| M080 | 273 | SettingsScreen | SettingRow `onPress` | Hesap oluştur | ✓ |
| M081 | 279 | SettingsScreen | SettingRow `onPress` | Çıkış yap | ✓ |
| M082 | 290 | SettingsScreen | TouchableOpacity `onLongPress` | Minito v{{version}} | ✓ |

### app/sounds.tsx

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M083 | 23 | SoundsScreen | TouchableOpacity `onPress` | Geri | ✓ |
### app/stats.tsx

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M084 | 103 | AnalyticsScreen | TouchableOpacity `onPress` | Geri | ✓ |
### app/success.tsx

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M085 | 77 | SuccessScreen | TouchableOpacity `onPress` | `params.example ? 'success.writeOwn' : 'success.breakAnother'` | ✓ |

### app/timer.tsx

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M086 | 160 | TimerScreen | SessionComplete `onTaskDone, onMore, onLater` | `title` | ✓ |
| M087 | 181 | TimerScreen | FocusTimer `onClock, onEnd, onCancel` | `title` | ✓ |
| M205 | 131 | TimerScreen | pencere `dialog.alert` | Hata / Bu oturum içgörülerine kaydedilemedi. | ✓ |
### src/components/ConfettiAnimation.tsx

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M088 | 69 | ConfettiAnimation | ConfettiCannon `onAnimationEnd` | (yazısız) | ✓ |
| M089 | 85 | ConfettiAnimation | ConfettiCannon `onAnimationEnd` | (yazısız) | ✓ |

### src/components/FocusCard.tsx

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M090 | 112 | FocusCard | TouchableOpacity `onPress` | Sayacı gizle / Bu adıma sayaç ekle | ✓ |
| M091 | 151 | FocusCard | TouchableOpacity `onPress` | Geri | ✓ |
| M092 | 162 | FocusCard | AnimatedTouchableOpacity `onPress` | YAPTIM / İleri | ✓ |
### src/components/InlineTimer.tsx

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M093 | 244 | InlineTimer | TouchableOpacity `onPress` | Sıfırla | ✓ |
| M094 | 262 | InlineTimer | DurationWheels `onChange, onTurning` | (yazısız) | ✓ |
| M095 | 270 | InlineTimer | TouchableOpacity `onPress` | Tamam | ✓ |
| M096 | 293 | InlineTimer | TouchableOpacity `onPress` | Ayarla | ✓ |
| M097 | 325 | InlineTimer | AnimatedTouchable `onPress` | Alarmı durdur | ✓ |
| M098 | 337 | InlineTimer | TouchableOpacity `onPress` | Bir dakika çıkar | ✓ |
| M099 | 347 | InlineTimer | AnimatedTouchable `onPress` | Duraklat / Devam et / Başla | ✓ |
| M100 | 368 | InlineTimer | TouchableOpacity `onPress` | Bir dakika ekle | ✓ |
### src/components/PanicKit.tsx

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M101 | 33 | PanicKit | TouchableOpacity `onPress` | Ara: {{number}} | ✓ |

### src/components/TaskInput.tsx

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M102 | 95 | TaskInput | TextInput `onChangeText` | `inputPlaceholder` / Neyi erteliyorsun? | ✓ |
| M103 | 129 | TaskInput | AnimatedTouchableOpacity `onPress` | Minito'luyor... / Minito'la! | ✓ |

### src/components/audio/FloatingAudioButton.tsx

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M104 | 82 | FloatingAudioButton | TouchableOpacity `onPress, onLongPress` | Odak sesleri | ✓ |
| M105 | 93 | FloatingAudioButton | SoundArt `onScreen` | (yazısız) | ✓ |
| M106 | 106 | FloatingAudioButton | BottomSheet `onClose` | Odak sesleri | ✓ |
| M107 | 107 | FloatingAudioButton | SoundList `onScreen` | (yazısız) | ✓ |

### src/components/audio/SoundList.tsx

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M108 | 28 | SoundList | TouchableOpacity `onPress` | ``audio.tracks.${track.id}.name`` | ✓ |
| M109 | 41 | SoundList | SoundArt `onScreen` | (yazısız) | ✓ |

### src/components/feedback/Dialog.tsx

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M110 | 78 | DialogProvider | Modal `onRequestClose` | Tamam | ✓ |
| M111 | 111 | DialogProvider | TouchableOpacity `onPress` | `open.cancelLabel` | ✓ |
| M112 | 124 | DialogProvider | TouchableOpacity `onPress` | Tamam | ✓ |
### src/components/feedback/EmptyState.tsx

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M113 | 37 | EmptyState | TouchableOpacity `onPress` | (yazısız) | ✓ |
### src/components/feedback/RouteErrorBoundary.tsx

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M114 | 35 | RouteErrorBoundary | TouchableOpacity `onPress` | (yazısız) | ✓ |
| M199 | 55 | RouteErrorBoundary | TouchableOpacity `onPress` | Geri | ✓ |
### src/components/feedback/useOpenSitePage.ts

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M206 | 13 | – | pencere `dialog.alert` | Sayfa açılamadı / Adresi bir tarayıcıda açabilirsin | ✓ |

### src/components/layout/BottomSheet.tsx

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M115 | 87 | BottomSheet | Pressable `onPress` | Kapat | ✓ |

### src/components/layout/HeaderUserWidget.tsx

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M116 | 35 | HeaderUserWidget | AnimatedTouchableOpacity `onPress` | (yazısız) | ✓ |

### src/components/planner/ProjectCard.tsx

Kullanan ekran: planner

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M117 | 97 | TaskItem | TouchableOpacity `onPress` | `task.title` | ✓ |
| M118 | 112 | TaskItem | TouchableOpacity `onPress` | {{title}} için odak oturumu başlat | ✓ |
| M119 | 134 | TaskItem | TouchableOpacity `onPress` | {{title}} için odak oturumu başlat | ✓ |
| M120 | 166 | NextStepPreview | TouchableOpacity `onPress` | {{title}} için odak oturumu başlat | ✓ |
| M121 | 204 | AddTaskRow | TextInput `onChangeText, onSubmitEditing` | Yeni adım ekle… / Adım ekle | ✓ |
| M122 | 217 | AddTaskRow | TouchableOpacity `onPress` | Adım ekle | ✓ |
| M123 | 265 | ProjectCard | pencere `dialog.confirm` | Bu proje silinsin mi? / “{{title}}” ve adımları tüm cihazlarından silinsin mi? / Sil / İptal | ✓ |
| M124 | 323 | ProjectCard | AnimatedTouchableOpacity `onPress, onLongPress` | `project.title` | ✓ |
| M125 | 356 | ProjectCard | NextStepPreview `onStartFocus` | (yazısız) | ✓ |
| M126 | 370 | ProjectCard | TaskItem `onToggle, onStartFocus` | (yazısız) | ✓ |
| M127 | 379 | ProjectCard | AddTaskRow `onAdd` | (yazısız) | ✓ |
| M128 | 389 | ProjectCard | TouchableOpacity `onPress` | Projeyi sil | ✓ |
### src/components/time/DurationWheels.tsx

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M129 | 78 | DurationWheels | View `onTouchStart` | Saat / sa / Dakika | ✓ |
| M130 | 155 | Wheel | View `onAccessibilityAction` | `label` | ✓ |
| M131 | 166 | Wheel | WheelPicker `onValueChanging, onValueChanged` | (yazısız) | ✓ |
### src/components/timer/FocusTimer.tsx

Kullanan ekran: timer

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M132 | 387 | FocusTimer | RoundButton `onPress` | Oturumu bitir | ✓ |
| M133 | 395 | FocusTimer | RoundButton `onPress` | Sesi kapat / Sesi aç | ✓ |
| M134 | 418 | FocusTimer | TouchableOpacity `onPress` | Bitir | ✓ |
| M135 | 423 | FocusTimer | TouchableOpacity `onPress` | Devam et | ✓ |
| M136 | 435 | FocusTimer | TouchableOpacity `onPress` | Saati çevir | ✓ |
| M137 | 444 | FocusTimer | TouchableOpacity `onPress` | Devam et / Duraklat | ✓ |
| M138 | 457 | FocusTimer | TouchableOpacity `onPress` | Beş dakika ekle | ✓ |
| M139 | 482 | FocusTimer | Pressable `onPress` | (yazısız) | ✓ |
| M140 | 549 | RoundButton | TouchableOpacity `onPress` | `label` | ✓ |
### src/components/timer/SessionComplete.tsx

Kullanan ekran: timer

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M141 | 67 | SessionComplete | TouchableOpacity `onPress` | Bunu bitirdim | ✓ |
| M142 | 77 | SessionComplete | TouchableOpacity `onPress` | 5 dakika daha | ✓ |
| M143 | 87 | SessionComplete | TouchableOpacity `onPress` | Sonra devam ederim | ✓ |
### src/features/auth/controller/useLeaveAccount.ts

Kullanan ekran: privacy, settings

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M144 | 22 | – | pencere `dialog.confirm` | Planların silinsin ve çıkılsın mı? / Minito'yu hesapsız kullanıyorsun; çıkarsan bu planlara bir daha kimse ulaşamaz. Bu yüzden çıkış yapınca kalıcı olarak silinirler. Onları korumak için önce hesap oluştur. / Sil ve çık / Kal | ✓ |
| M145 | 48 | – | pencere `dialog.alert` | Hata / `isGuest ? 'errors.deleteFailed' : 'errors.signOutFailed'` | ✓ |
### src/features/auth/ui/AuthForm.tsx

Kullanan ekran: account, login

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M146 | 54 | LegalNote | TouchableOpacity `onPress` | (yazısız) | ✓ |
| M147 | 204 | AuthForm | TouchableOpacity `onPress` | Başla | ✓ |
| M148 | 220 | AuthForm | TouchableOpacity `onPress` | Hesabım var | ✓ |
| M149 | 268 | AuthForm | TextInput `onChangeText, onSubmitEditing` | Sana nasıl hitap edelim? | ✓ |
| M150 | 285 | AuthForm | TextInput `onChangeText, onSubmitEditing` | E-posta | ✓ |
| M151 | 303 | AuthForm | TextInput `onChangeText, onSubmitEditing` | Şifre | ✓ |
| M152 | 320 | AuthForm | TouchableOpacity `onPress` | Hesap oluştur / Giriş yap | ✓ |
| M153 | 336 | AuthForm | TouchableOpacity `onPress` | Şifreni mi unuttun? | ✓ |
| M154 | 350 | AuthForm | TouchableOpacity `onPress` | Zaten hesabın var mı? Giriş yap / Hesabın yok mu? Hesap oluştur | ✓ |
| M155 | 369 | AuthForm | TouchableOpacity `onPress` | Google ile devam et | ✓ |
| M156 | 388 | AuthForm | AppleAuthentication.AppleAuthenticationButton `onPress` | (yazısız) | K |
### src/features/auth/ui/DisplayNameEditor.tsx

Kullanan ekran: index

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M157 | 49 | DisplayNameEditor | TextInput `onChangeText, onSubmitEditing` | Adın ya da takma adın / Sana nasıl hitap edelim? | ✓ |
| M158 | 68 | DisplayNameEditor | TouchableOpacity `onPress` | İptal / Şimdi değil | ✓ |
| M159 | 77 | DisplayNameEditor | TouchableOpacity `onPress` | Kaydet | ✓ |
### src/features/auth/ui/PasswordResetForm.tsx

Kullanan ekran: login

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M160 | 141 | PasswordResetForm | TouchableOpacity `onPress` | Geri | ✓ |
| M161 | 193 | PasswordResetForm | TextInput `onChangeText, onSubmitEditing` | E-postadaki kod | ✓ |
| M162 | 209 | PasswordResetForm | TextInput `onChangeText, onSubmitEditing` | Yeni şifre | ✓ |
| M163 | 228 | PasswordResetForm | TextInput `onChangeText, onSubmitEditing` | E-posta | ✓ |
| M164 | 247 | PasswordResetForm | TouchableOpacity `onPress` | `isCodeStep ? 'passwordReset.save' : 'passwordReset.send'` | ✓ |
| M165 | 263 | PasswordResetForm | TouchableOpacity `onPress` | {{seconds}} sn sonra yeni kod isteyebilirsin / Yeni kod gönder | ✓ |
### src/features/health/ui/ServiceNotice.tsx

Kullanan ekran: index

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M166 | 44 | ServiceNotice | TouchableOpacity `onPress` | Tekrar dene | ✓ |
### src/features/settings/useEndAlert.ts

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M167 | 48 | – | pencere `dialog.confirm` | Bildirimler kapalı / Telefonun Minito'nun bildirimlerini engelliyor. Ayarlardan izin verebilirsin. / Ayarları aç / İptal | ✓ |
| M168 | 86 | – | pencere `dialog.confirm` | Süre bitince haber vereyim mi? / Minito'dan çıkıp telefonunu kullanabilirsin. Oturum bitince haber verir. İstemediğin hiçbir şeyi göndermez. / Haber ver / Gerek yok | ✓ |
| M169 | 108 | – | pencere `dialog.confirm` | Tam vaktinde gelsin mi? / Telefonun bildirimi bir süre bekletebilir. Açılan sayfada Minito'nun alarm kurmasına izin verirsen tam vaktinde gelir. / Ayarları aç / Böyle kalsın | ✓ |
### src/features/tasks/controller/useAiConsent.ts

Kullanan ekran: index

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M170 | 22 | – | pencere `dialog.confirm` | Planını yapay zekâ hazırlıyor / Sana özel adımlar için yazdığın metin OpenAI'ye gönderilir. Bir adımda takılırsan o adım ve seçtiğin neden de gönderilir. Adın ve e-posta adresin gönderilmez. İzin vermezsen Minito hazır, genel adımlarla çalışır. / Seçimini Gizlilik ve Veri ekranından istediğin zaman değiştirebilirsin. / İzin ver | ✓ |
| M203 | 33 | – | pencere `dialog.alert` | Hata / Seçimin kaydedilemedi, bir şey değişmedi. | ✓ |
### src/features/tasks/controller/usePlanReminder.ts

Kullanan ekran: index

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M171 | 65 | – | pencere `dialog.confirm` | Bildirimler kapalı / Telefonun Minito'nun bildirimlerini engelliyor. Ayarlardan izin verebilirsin. / Ayarları aç / İptal | ✓ |
| M200 | 102 | – | pencere `dialog.alert` | Hatırlatma kurulamadı (izin yok) | ✓ |
| M201 | 110 | – | pencere `dialog.alert` | Hatırlatma kurulamadı (hata) | K |
| M202 | 125 | – | pencere `dialog.alert` | Hatırlatma kaldırılamadı | K |
### src/features/tasks/ui/BreakdownFeedback.tsx

Kullanan ekran: success

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M172 | 54 | BreakdownFeedback | TouchableOpacity `onPress` | `option.labelKey` | ✓ |
### src/features/tasks/ui/ExampleTasks.tsx

Kullanan ekran: index

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M173 | 21 | ExampleTasks | TouchableOpacity `onPress` | {{steps}} küçük adım, {{minutes}} dakika | ✓ |
### src/features/tasks/ui/ReminderSheet.tsx

Kullanan ekran: index

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M174 | 32 | ReminderSheet | BottomSheet `onClose` | Ne zaman hatırlatayım? | ✓ |
| M175 | 34 | ReminderSheet | TouchableOpacity `onPress` | `kind === 'morning' && new Date(at).getDate() === new Date().getDate() ? 'reminder.thisMorning' : `reminder.${kind}`` | ✓ |
| M176 | 52 | ReminderSheet | TouchableOpacity `onPress` | Hatırlatmayı kaldır | ✓ |
### src/features/tasks/ui/StuckHelp.tsx

Kullanan ekran: focus

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M177 | 47 | StuckHelp | TouchableOpacity `onPress` | Takıldım | ✓ |
| M178 | 66 | StuckHelp | TouchableOpacity `onPress` | ``stuck.reasons.${reason}`` | ✓ |
| M179 | 77 | StuckHelp | TouchableOpacity `onPress` | Vazgeç | ✓ |
### src/features/tasks/ui/TaskHistoryList.tsx

Kullanan ekran: history, index

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M180 | 49 | TaskHistoryRow | TouchableOpacity `onPress, onLongPress` | Tamamlandı / {{done}}/{{total}} adım | ✓ |
| M181 | 123 | TaskHistoryList | TaskHistoryRow `onOpen, onDelete` | (yazısız) | ✓ |
| M182 | 144 | TaskHistoryList | TouchableOpacity `onPress` | Tekrar dene | ✓ |
| M183 | 167 | TaskHistoryList | TouchableOpacity `onPress` | Tümünü gör | ✓ |
### src/features/tasks/ui/confirmDeleteBreakdown.ts

Kullanan ekran: history, index

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M184 | 17 | – | pencere `dialog.confirm` | Bu plan silinsin mi? / Tüm cihazlarından kaldırılacak. / Sil / İptal | ✓ |
| M185 | 29 | – | pencere `dialog.alert` | Hata / Silinemedi. Lütfen tekrar dene. | ✓ |
### src/modals/DashboardModal.tsx

Kullanan ekran: index, planner

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M186 | 96 | DashboardModal | TouchableOpacity `onPress` | Kapat | ✓ |
| M187 | 113 | DashboardModal | TouchableOpacity `onPress` | `label` | ✓ |
### src/modals/SessionSetupModal.tsx

Kullanan ekran: index, planner

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M188 | 50 | StartButton | TouchableOpacity `onPress` | Başlat | ✓ |
| M189 | 210 | SessionSetupModal | TouchableOpacity `onPress` | Kapat | ✓ |
| M190 | 234 | SessionSetupModal | TouchableOpacity `onPress` | {{count}} dk | ✓ |
| M191 | 250 | SessionSetupModal | DurationWheels `onChange, onTurning` | (yazısız) | ✓ |
| M192 | 279 | SessionSetupModal | TrackChip `onPress` | Sessiz | ✓ |
| M193 | 286 | SessionSetupModal | TrackChip `onPress` | ``audio.tracks.${track.id}.name`` | ✓ |
| M194 | 298 | SessionSetupModal | StartButton `onPress` | (yazısız) | ✓ |
| M195 | 315 | TrackChip | TouchableOpacity `onPress` | (yazısız) | ✓ |
## 3. Bulgular

### M001–M025 (27 Aralık 2026)

Kod okunarak bulundu. Açık kalan yok; düşük önemlilerin düzeltmeleri "Düşük önemli bulgular" başlığında.

- `rem` 14 olarak derleniyor (NativeWind varsayılanı): `h-11` 38,5, `h-10` 35 eder.
- Listede satırı olmayan öğe: `app/history.tsx:91`, boş ekrandaki "Tekrar dene". Bileşenin kendisi M113'te.

**Düzeltildi (27 Aralık 2026).** Testte ya da kodda doğrulandı:

- **M022:** Menü düğmesinin adı ve rolü var, dokunma alanı 52.
- **M196 (yeni):** Odak ekranına kapatma düğmesi eklendi; iOS'ta çıkış yolu yoktu.
- **M025:** Silinen görevin kayıtlı oturumu ve hatırlatması da siliniyor. Kart çift dokunuşta ekranı bir kez açıyor.
- **M005:** Plan, düğmeye basılınca kaydediliyor. "Hareketi azalt" açıkken konfeti yok.
- **M007:** Sayaç işlerken ya da duraklatılmışken gizleme düğmesi çıkmıyor. "Hareketi azalt" açıkken durağan kutlama görünüyor. Ok "Önceki adım" diye okunuyor.
- **M014, M197 (yeni):** Yenileme başarısızsa listenin üstünde söyleniyor, sayfalama sürüyor.
- **M013:** Geri dönünce yüklü kayıt sayısı korunuyor.
- **M015:** Yazılan iş silinmiyor.
- **M017:** Yazı ne yapılacağını söylüyor. Oturumu yenilenemeyen misafir hazır adımlarla başlıyor.
- **M003:** Ekrandan çıkılmışsa uygulama bir daha geri gitmiyor.

### M026–M050 (27 Aralık 2026)

Kod okunarak bulundu. Açık kalan yok; düşük önemlilerin düzeltmeleri "Düşük önemli bulgular" başlığında.

**Düzeltildi (27 Aralık 2026).** Testte ya da kodda doğrulandı:

- **M050:** Kartı yalnızca üst kısmı açıp kapatıyor; içindeki düğmeler ayrı. Yazılan alt görev kart kapansa da duruyor.
- **M036, M037:** Pencere kapanınca yazılanlar ve gelen öneriler korunuyor, yeniden açılınca kaldığı yerden sürüyor. Hazırlanmakta olan öneri ise kapatınca düşüyor.
- **M044, M047:** Kutuda kalan alt görev de projeye ekleniyor. Kutunun ekran okuyucu etiketi var.
- **M041, M042:** "Şimdi değil" kaydedilmiyor, sonra yeniden sorulabiliyor. Düğmeler 48.
- **M028:** Odak ya da sayaç ekranındaki kişinin üstüne yeni plan açılmıyor; plan listede bekliyor, kaydedilemediyse yazı kutuda kalıyor. Çift dokunuş iki plan istemiyor. EN'de tekil sayı düzgün.
- **M031:** Hatırlatma kurulamaz ya da kaldırılamazsa nedeni söyleniyor. "Kaldır" 48.
- **M026:** Geri getirilemeyecek bir plan ya da kurulu hatırlatma varsa önce soruyor. Alan 48.
- **M030:** Satırlar ve "Tümünü gör" ekranı bir kez açıyor. "Tekrar dene" rolünü ve yüklendiğini söylüyor.
- **M034:** Yazılmaya başlanan giriş formu açık kalıyor.
- **M035:** Çıkış düğmesi 48.

### M051–M075 (27 Aralık 2026)

Kod okunarak bulundu. Açık kalan yok; düşük önemlilerin düzeltmeleri "Düşük önemli bulgular" başlığında.

- Üretimde bakıldı (27 Aralık, salt okunur): görev kayıtları ve sayaçların temizlik işleri çalışıyor, `AI_PROVIDER` "openai". Misafir hesaplarını silen iş kurulu değil. `AI_PROVIDER` "gemini" yapılırsa metin OpenAI'ye değil Google'a gider; izin yazısı yalnızca OpenAI diyor.
**Düzeltildi (27 Aralık 2026).** Testte ya da kodda doğrulandı:

- **M061:** Silme yanıtı gelmezse hesabın gerçekten silinip silinmediği soruluyor; silindiyse iş tamamlanıyor. Çıkış yarım kaldıysa ya da silindiği doğrulanamadıysa ekran bunu söylüyor.
- **M065:** Dışa aktarılan dosya hesapla birlikte, yoksa bir saatten eskiyse sonraki açılışta ya da dışa aktarmada siliniyor. Telefondaki odak geçmişi ve izin yanıtı da dosyada.
- **M055, M060:** Paylaşımdan sonra "Başarılı" denmiyor. Koddaki İngilizce yedek yazılar kalktı.
- **M063:** Seçim kaydedilemezse anahtar geçerli olan duruma dönüyor ve bunu söylüyor.
- **M071:** Dokunma alanı yaklaşık 48; ekran okuyucu "Türkçe" ve "English" diyor.
- **Gizlilik notu (satırı yok):** Plan isteklerinin kaydında hazırlanan adımların da durduğunu ve kaydın 90 güne kadar kaldığını söylüyor.

### M076–M100 (27 Aralık 2026)

Kod okunarak bulundu. Açık kalan yok; düşük önemlilerin düzeltmeleri "Düşük önemli bulgular" başlığında.

**Düzeltildi (27 Aralık 2026).** Testte doğrulandı:

- **M099:** Adım sayacı plan ya da uygulama kapansa da sürüyor, geri dönünce kaldığı yerden devam ediyor. "Süre bitince haber ver" açıksa başka uygulamadayken bildirim geliyor. Adım değişince, plan bitince ya da kaldırılınca, başka plan açılınca susuyor.
- **M096, M098, M100:** Duraklatılmış sayaç, süresi değiştirilince de duraklatılmış kalıyor; gizleme düğmesi çıkmıyor. Çarkta 0 seçilirse önceki süre korunuyor.
- **M087:** Kişinin kendi duraklattığı oturumda X'ten sonra Android geri tuşu yalnızca soruyu kapatıyor, oturum duraklatılmış kalıyor. Ekrandaki "Devam et" yazdığı gibi devam ettiriyor.

### M101–M125 (27 Aralık 2026)

Kod okunarak bulundu. Açık kalan yok; düşük önemlilerin düzeltmeleri "Düşük önemli bulgular" başlığında.

- `hitSlop` Android'de üst bileşenin dışına da taşıyor (React Native 0.86 kaynağında bakıldı), yeter ki üstte `overflow: hidden` olmasın. M116 (52) ve M119 (48) bu yüzden K.
**Düzeltildi (27 Aralık 2026).** Testte ya da kodda doğrulandı:

- **M101:** Arama açılamazsa düğmenin altında numarayı başka bir telefondan arayabileceği yazıyor; ekran okuyucu da söylüyor.
- **M110:** Ortak pencerede yazı kaydırılıyor, düğmeler hep ekranda. Düğmeler yan yana sığmazsa alt alta geçiyor.
- **M104, M198 (yeni):** iOS'ta odak ekranı ses düğmesini kendi içinde de çiziyor.
- **M118:** Alt görev satırları en az 48 yüksekliğinde.

### M126–M145 (27 Aralık 2026)

Kod okunarak bulundu. **Düzeltildi.** Testte ya da kodda doğrulandı:

- **M145:** Misafirin planları silinmişken "Hesap silinemedi" denmiyor. Çıkış yarım kaldıysa ya da silindiği doğrulanamadıysa ekran bunu söylüyor.
- **M130:** iPhone'da ekran okuyucu çarkın değerini yüzde değil sayı olarak okuyor.
- **M131:** Büyük yazı boyutunda çarkın rakamları yerinden kaymıyor. Seçili satırın bandı rakamlardan 4 birim yukarıdaydı, artık tam ortasında (28 Aralık, emülatörde ölçüldü).
- **M129:** 360'tan dar ekranda üç çark ve birimleri daralıyor, kırpılmıyor.
- **M132, M087:** Telefonun saati geri alınırsa X süreyi sormadan atmıyor.
- **M134:** Telefon yan yatıkken de "Geçen süren kaydedilir" ve "Duraklatıldı" okunuyor.
- **M141:** Telefon bir kez titriyor. Düğme "Bunu bitirdim".
- **M128:** Düğme "Projeyi sil" diyor, soluk değil, dokunma alanı 52.
- Bilerek bırakılan: M142'ye hızlı iki dokunuş yalnızca tur numarasını iki artırır.

### M146–M165 (27 Aralık 2026)

Kod okunarak bulundu. **Düzeltildi.** Testte ya da kodda doğrulandı:

- **M154, M155, M156:** "Başla" olmadıktan sonra Google, Apple ya da kayıt/giriş geçişine basınca form kapanmıyor.
- **M155, M156:** Bağlantı yokken "bu cihazda kullanılamıyor" denmiyor.
- **M147, M152, M155, M157, M164:** Hatalar ve bilgiler ekran okuyucuya iki sistemde de söyleniyor. Beklerken düğmeler adını koruyor.
- **M156, M165:** Apple ile girişte ve yeni kod istenirken beklendiği görünüyor.
- **M153, M160:** Şifre yenilemeden dönünce e-posta kutuda duruyor, form açık (özellik şu an kapalı).
- **M146, M148, M158, M159:** Dokunma alanları en az 48.

### M166–M185 (27 Aralık 2026)

Kod okunarak bulundu. **Düzeltildi.** Testte ya da kodda doğrulandı:

- **M170:** Android geri tuşu "hayır" diye kaydedilmiyor. O seferlik metin gönderilmiyor, sonra yeniden soruluyor. "İzin ver" kaydedilemezse söyleniyor.
- **M168, M169:** Bildirim sorularında da geri tuşu yanıt sayılmıyor. Yalnızca hatırlatma kuran kişi de "tam vaktinde" ayarını Ayarlar'da buluyor.
- **M171:** Ayarlardan izin verip dönünce seçilen hatırlatma kuruluyor. Gün dönünce "yarın" yazısı "bugün" oluyor.
- **M172:** Seçenekler 48, teşekkür okunuyor, iki dil aynı şeyi soruyor.
- **M181:** Ana ekranda yenileme başarısızsa listenin üstünde söyleniyor.
- **M183:** "Tümünü gör" ilk satırla çakışmıyor.
- **M177, M178, M179:** Düğmeler 48; iPhone'da da adımın kolaylaştırıldığı söyleniyor.

### M186–M197 (27 Aralık 2026)

Kod okunarak bulundu. **Düzeltildi.** Testte ya da kodda doğrulandı:

- **M186, M189:** Menü ya da oturum penceresi açıkken Android'in ekran okuyucusu arkadaki ekrana geçmiyor.
- **M189:** Planlayıcı pencere açıkken kapanırsa denenen ses susuyor, önceki ses geri geliyor.
- **M194:** Hızlı iki dokunuş iki oturum başlatmıyor.
- **M190, M192, M193, M195:** Düğmeler 48. EN'de süre "15 min". Ses açıklaması ("kulaklıkla") okunuyor.

### Düşük önemli bulgular (27 Aralık 2026)

M001–M125 arasında açık kalanlar. **Düzeltildi.** Testte ya da kodda doğrulandı:

- **Adlar:** Yazılan şeye "görev", ondan çıkana "plan", planlayıcıdaki satırlara "adım" deniyor (M010, M043, M123). "Ses" (M108), "sayaç" (M090), "tekrar dene" / "Try again" (M011), "Çıkış yap" ve "Gizlilik ve veri" (M067, M076, M081) her yerde aynı. "örn." (M102).
- **Dokunma alanları:** Geri düğmeleri ve kalan küçük düğmeler 48 (M002, M004, M008, M012, M019–M021, M023, M024, M027, M045, M046, M049, M062, M070, M083, M084, M093, M095, M097–M100, M111–M114, M117, M121, M122). M039'da renkler 48 yüksek; 360'lık ekranda genişliği yaklaşık 45.
- **Çift dokunuş:** Ekranlar bir kez açılıyor (M010, M021, M076, M080). Oturum sonu planlayıcıdan çıkarmıyor (M086, M087). "İleri" bir adım atlatıyor (M092).
- **M023:** "Tekrar dene" çevrimdışı şeridini kaldırıyor. **M016:** Düğme "Giriş yap" diyor.
- **M064:** Kapatma kaydedilemezse anahtar geri dönüyor ve söyleniyor. **M066:** Hesap silinirken çıkış ve dışa aktarma kapalı.
- **M067:** Çıkış başarısız olursa kurulu hatırlatma duruyor. **M081:** Kilitli satır soluk.
- **M077, M078, M079:** Sayfa açılamazsa adresi söyleniyor. **M086, M087:** Oturum içgörülere yazılamazsa söyleniyor.
- **M098, M100:** Kapalı "−" ve "+" soluk. **M038:** Kutunun adı okunuyor, "ileri" adım kutusuna geçiyor. **M048:** Yazının kontrastı arttı.
- **M114, M199 (yeni):** Hata ekranından geri dönülebiliyor; "raporlandı" denmiyor.
- **M104, M124:** Ekran okuyucu çalan sesi ve projenin yüzdesini söylüyor. **M117:** Telefon bir kez titriyor.
- Bilerek bırakılan (M092): biten bir planın içgörü kaydı yazılamazsa söylenmiyor. iPhone'da odak ekranının üstünde pencere açılamıyor ve kaybolan yalnızca bir istatistik satırı.

### Android emülatöründe deneme (27 Aralık 2026)

Android 16, iki dil, sahte sunucu. En büyük yazı ve 360 genişlik, TalkBack, yatay ekran, bağlantısız ve yavaş sunucu da denendi. **Düzeltildi**, sonra emülatörde yeniden görüldü:

- **Başlıklar:** Planlayıcı başlığı bazen saatin altında kalıyordu. Yerel `SafeAreaView` boşluğu ara sıra uygulamıyor; yerine `SafeArea` geldi. Ana ekran artık durum çubuğunun altından başlıyor.
- **Adım süresi bildirimi:** Basınca yalnızca ana ekran açılıyordu; artık o adım açılıyor.
- **Planlayıcı:** Yeni telefonda projeler henüz gelmemişken "Henüz proje yok" diyordu; artık gelmediğini söylüyor.
- **Açılış:** Giriş yapmış kişiye giriş formu, yeni gelene e-posta formu bir an görünmüyor. Gri yükleme ekranı kalktı.
- **M158:** Ad kartında "Şimdi değil" hatırlanıyor; kart her açılışta dönmüyor.
- **M102:** 400 karakterden sonra sayaç kendi satırında, son satıra değmiyor.
- **M092:** Adım bitince çıkan yazı arkadaki sayaçla karışmıyor.
- **M106, M031:** Ses listesi ya da hatırlatma sorusu açıkken TalkBack arkadaki ekrana geçmiyor. **M130:** Her çark tek durak.
- **Klavye:** Düğmeler klavye açılınca da, yazı uzayınca da üstte kalıyor. **M040:** "Minito'dan adım iste" klavyeyi kapatıyor.
- **Hareketi azalt:** Planlayıcı kartı ve odak kartı içerik değişince doğru boyutta.
- **Büyük yazı:** Menü, süre seçenekleri, proje yüzdesi ve geçmiş satırı taşmıyor.
- **Yazılar:** İki dilde de cümle düzeni ("Giriş yap", "Odak sesleri"). Çıkış, dışa aktarma ve silme hataları ne yapılacağını söylüyor. Uygulamanın telefondaki adı "Minito" (sonraki derlemede).

Sorun çıkmayanlar: hesap silinince sonuç penceresi ile giriş ekranının sırası; alarm çalarken adım değiştirme; uygulama kapalıyken oturum, adım ve hatırlatma bildirimi; tam vaktinde izni verilmeden bildirim yaklaşık 20 saniye geç, verilince tam vaktinde; X'e hızlı iki dokunuş; en büyük yazıda yapay zekâ izni.

### Kalan satırlar ve ekran durumları (27 Aralık 2026)

K kalan 116 satırın 111'i ve 1. bölümde ☐ kalan hücrelerin biri dışında hepsi emülatörde denendi. TalkBack'in söylediği her cümle kaydından okundu. **Düzeltildi**, sonra emülatörde yeniden görüldü:

- **Bağlantısız açılış:** Oturumun süresi dolmuşken bağlantı yoksa uygulama 51 saniye bekletip giriş formunu gösterecekti. Artık kayıtlı oturumla ana ekran açılıyor, yazılan iş hazır adımlarla başlıyor.
- **M013:** Listenin sonunda yükleme başarısızsa istek kendiliğinden yinelenmiyor (8 saniyede 12 istek gidiyordu); "Tekrar dene" bekliyor.
- **Hatalar ve bilgiler (TalkBack):** Giriş hatası, teşekkür ve "hazırlanıyor" yazısı ekrana geliyor ama okunmuyordu: Android, metniyle birlikte gelen bir kutuyu duyurmuyor. Bu tür yazıların hepsi artık `useAnnounce` ile, bir kez söyleniyor.
- **Sayaçlar (TalkBack):** Sayacın üstünde duran kişiye her saniye okunmuyor; dakikada bir, son dakikada on saniyede bir. Oturumun bittiği söyleniyor. Boş satır ve adım numarasının rozeti durak değil.
- **M004:** Adımsız açılan odak ekranı başka bir planın hatırlatmasını silmiyor (kodda).
- **Adım süresi bildirimi:** Hatırlatma sorusu açıkken basınca soru kapanıyor, geri tuşu ana ekrana dönüyor.
- **M158:** "Şimdi değil" hesap başına hatırlanıyor; aynı telefondaki ikinci kişiye yeniden soruluyor.
- **M020, M021:** En büyük yazıda "Adını ekle" harf harf bölünmüyor, düğmeler alt satıra iniyor. **M071, M074:** Ayarlar'da da bölünen kelime yok.
- **M203, M204:** Yazı ilk soruda da doğru: "Seçimin kaydedilemedi, bir şey değişmedi."
- **Tekrarlar kalktı:** Adım kartında durma noktasının başlığı ve destek ekranının altındaki "Yalnız değilsin" kutusu; ikisi de yakınındaki yazıyı yineliyordu.

Emülatörde denenemeyenler (K ya da ☐ kaldı): M156, M198 (yalnızca iPhone); M057, M201, M202 ve `app/sounds.tsx` hata durumu (telefonun kendisi hata vermeden oluşmuyor).

Bilerek bırakılan: uygulamayla gelen bir ses dosyası açılamazsa söylenmiyor; titreşim ya da bitiş sesi seçimi yazılamazsa söylenmiyor.

Hâlâ bakılacak:

- **iPhone ve iPad:** yeni proje penceresinde kriz algılanınca panik ekranı; "Saati çevir" (iPad'de bölünmüş ekranda dönmeyebilir); odak ekranındaki ses düğmesi ve listesi; şifre yöneticisi; Apple düğmesinin dili; VoiceOver.
- **Gerçek Android telefon:** titreşim, seslerin duyulması, pil tasarrufunun bildirimi geciktirmesi, Google ile giriş.
