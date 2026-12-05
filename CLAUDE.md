@AGENTS.md

# GİT SENKRONIZASYON KURALLARI

Bu proje iki farklı bilgisayar arasında (dükkan PC + ev laptop) GitHub üzerinden senkronize ediliyor.

## Her Oturum Başında
1. **İLK ÖNCE GIT PULL YAP**: `git pull` komutuyla GitHub'daki son değişiklikleri çek
2. **Çakışma Durumunda**: Hiçbir şeyi silmeden önce kullanıcıya açıkla ve sor

## İş Bittiğinde
1. **Commit Et**: Değişiklikleri anlamlı, Türkçe bir mesajla commit et
2. **Push Et**: GitHub'a gönder
3. **Kontrol Et**: Push etmeden önce commit edilmemiş değişiklik kalmadığından emin ol

## İletişim
- Her zaman Türkçe ve teknik olmayan, sade bir dille açıkla
- Kullanıcı teknik detay istemediği sürece basit tut

# YAYIN (PRODUCTION) KURALI
- Kullanıcı güvenlik zaafiyetleri raporunu onaylamadan site production'a (yayına) ALINMAZ.
- Güncel yapılacaklar listesi `NOTLAR.md` en üstündedir; oturum başında oku.
