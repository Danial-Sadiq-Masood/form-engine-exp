import { schema } from "./schema";
import Graph from "graphology";
import { topologicalSort } from "graphology-dag";

const ValidationFlags = {
  VALID : 0,
  INVALID : 1,
  SKIPPED : 2,
  PENDING : 3
}

class FormEngine {
  instance;
  schema;
  graph;
  asyncCalcNumber;
  constructor(schema) {
    this.schema = schema;
    this.instance = {};

    this.schema.model.binds.forEach((d) => {
      this.instance[d.path] = { isValid: ValidationFlags.PENDING, val: undefined };
    });

    this.graph = new FormGraph(this.schema.model.binds);

    this.asyncCalcNumber = 0;
  }

  async updateValue(path, value){
    this.setValue(path, {isValid : ValidationFlags.PENDING, val: value});
    const order = this.graph.topologicalSort();
    const status = await this.evaluate(order, path);
    
    Object.entries(status)
      .filter(([k,_]) => k != "info")
      .forEach(([k,v]) => {
        this.instance[k] = v;
      })

    return status;
  }

  setValue(path, value) {
    this.instance[path] = value;
  }

  async evaluate(order, startingPath) {
    const status = {};

    for (const path of order) {
      let valueObj = this.getValue(path);
      let val = valueObj.val;
      const binding = this.getBinding(path);
      const dependsOnVals = binding.dependsOn
        ? binding.dependsOn.reduce((acc, d) => {
            acc[d] = status[d]?.val || this.instance[d].val;
            return acc;
          }, {})
        : {};

      if(path !== startingPath){
        if(!binding.dependsOn || (binding.dependsOn && !binding.dependsOn.includes(startingPath))){
          continue;
        }
      }

      const allDependenciesPresent = Object.values(dependsOnVals).every(
        (d) => d !== undefined
      );

      console.log(path, val, dependsOnVals, allDependenciesPresent);

      if(!allDependenciesPresent){
        status[path] = { valid: ValidationFlags.SKIPPED , val: val };
        continue;
      }

      if (binding.calculate && allDependenciesPresent) {
        console.log("calculating for ", path);
        val = binding.calculate(dependsOnVals);
      }else if(binding.asyncCalculate && allDependenciesPresent){
        this.asyncCalcNumber += 1;
        const currentAsyncNumber = this.asyncCalcNumber;
        val = await binding.asyncCalculate(dependsOnVals);

        if(currentAsyncNumber != this.asyncCalcNumber){
          return {info:"Cancelled"}
        }
      }

      let validationRes = {error : false}

      if (binding.required && val == undefined) {
        console.log("checking required for ", path);
        validationRes = {error : true, message : "Required Value"}
      }

      if (!validationRes.error && binding.constraint && allDependenciesPresent) {
        console.log("checking validity for ", path);
        validationRes = binding.constraint(val, dependsOnVals);
      }

      let fieldStatus = validationRes.error ?
        { valid: ValidationFlags.INVALID, val: undefined, errorMessage : validationRes.message}
      :
        { valid: ValidationFlags.VALID , val: val }

      status[path] = fieldStatus;
    }

    status.info = "Completed";
    return status;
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
