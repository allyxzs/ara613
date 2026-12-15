.PHONY: build test demo grafico serve assets check clean

build:
	./bin/ara613 --version

test:
	node --test tests/*.test.ts

demo:
	./bin/ara613 demo

grafico:
	./bin/ara613 grafico assets/grafico.svg

serve:
	./bin/ara613 serve

assets:
	python3 tools/make_assets.py

check: test
	./bin/ara613 grafico /tmp/ara613-grafico-check.svg
	diff assets/grafico.svg /tmp/ara613-grafico-check.svg
	./bin/ara613 demo > /dev/null
	./bin/ara613 analisar exemplo/contatos.json --hoje 2026-12-15 > /dev/null

clean:
	rm -rf node_modules dist
