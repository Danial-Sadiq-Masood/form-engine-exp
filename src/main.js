import { schema } from "./schema";
import Graph from "graphology";
import { topologicalSort } from "graphology-dag";

const ValidationFlags = {
  VALID : 0,
  INVALID : 1,
  SKIPPED : 2,
}

class FormEngine {
  instance;
  schema;
  graph;
  asyncCalcBatchNumber;
  constructor(schema) {
    this.schema = schema;
    this.instance = {};

    this.schema.model.binds.forEach((d) => {
      this.instance[d.path] = { isValid: undefined, val: undefined };
    });

    this.graph = new FormGraph(this.schema.model.binds);

    this.asyncCalcBatchNumber = 0;
  }

  updateValue(path, value){
    this.setValue(path, {isValid : ValidationFlags.SKIPPED, val: value});
    return this.evaluate();
  }

  setValue(path, value) {
    this.instance[path] = value;
  }

  evaluate() {
    const errors = {};

    const order = this.graph.topologicalSort();
    for (const path of order) {
      let valueObj = this.getValue(path);
      let val = valueObj.val;
      const binding = this.getBinding(path);
      const dependsOnVals = binding.dependsOn
        ? binding.dependsOn.reduce((acc, d) => {
            acc[d] = this.instance[d].val;
            return acc;
          }, {})
        : {};

      const allDependenciesPresent = Object.values(dependsOnVals).every(
        (d) => d !== undefined
      );

      console.log(path, val, dependsOnVals, allDependenciesPresent);

      if(!allDependenciesPresent){
        this.setValue(path, { isValid: ValidationFlags.SKIPPED , val: val });
        continue;
      }

      if (binding.calculate && allDependenciesPresent) {
        console.log("calculating for ", path);
        val = binding.calculate(dependsOnVals);
      }

      let isValid = true;

      if (binding.required && val == undefined) {
        console.log("checking required for ", path);
        isValid = false;
        errors[path] = "Required Value";
      }

      if (isValid && binding.constraint && allDependenciesPresent) {
        console.log("checking validity for ", path);
        const validationRes = binding.constraint(val, dependsOnVals);
        if (validationRes.error) {
          isValid = false;
          errors[path] = validationRes.message;
        }
      }

      if (!isValid) {
        this.setValue(path, { isValid: ValidationFlags.INVALID, val: undefined });
      } else {
        this.setValue(path, { isValid: ValidationFlags.VALID , val: val });
      }
    }

    return errors;
  }

  getValue(path) {
    return this.instance[path];
  }

  getBinding(path) {
    return this.schema.model.binds.find((b) => b.path === path);
  }
}

class FormGraph {
  constructor(binds) {
    this.binds = binds;

    this.graph = new Graph({ multi: false, type: "directed" });

    binds.forEach((b) => {
      this.graph.addNode(b.path);
    });

    binds.forEach((b) => {
      if (b.dependsOn) {
        b.dependsOn.forEach((d) => {
          this.graph.addEdge(d, b.path);
        });
      }
    });
  }

  topologicalSort() {
    return topologicalSort(this.graph);
  }
}

const formModel = new FormEngine(schema);

window.formModel = formModel;

console.log(formModel);

console.log("123");
